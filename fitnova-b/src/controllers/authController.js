import User from "../models/User.js";
import bcrypt from "bcryptjs";
import generateToken from "../utils/generateToken.js";
import validator from "validator";
import { OAuth2Client } from "google-auth-library";

const googleClient = new OAuth2Client();

// REGISTER
export const registerUser = async (req, res) => {
  try {
    const { name, username, email, password } = req.body;

    if (!name || !username || !email || !password) {
      return res.status(400).json({
        message: "Please fill all fields",
      });
    }

    if (!validator.isLength(name, { min: 3 })) {
      return res.status(400).json({
        message: "Name must be at least 3 characters",
      });
    }

    if (!validator.isLength(username, { min: 3 })) {
      return res.status(400).json({
        message: "Username must be at least 3 characters",
      });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).json({
        message: "Invalid email",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters",
      });
    }

    const userExists = await User.findOne({ email });

    if (userExists) {
      return res.status(400).json({
        message: "User already exists",
      });
    }

    const usernameExists = await User.findOne({ username });

    if (usernameExists) {
      return res.status(400).json({
        message: "Username already taken",
      });
    }

    // Hash Password
    const salt = await bcrypt.genSalt(10);

    const hashedPassword = await bcrypt.hash(password, salt);

    // Create User
    const user = await User.create({
      name,
      username,
      email,
      password: hashedPassword,
    });

    console.log(user);

    res.status(201).json({
      _id: user._id,
      name: user.name,
      username: user.username,
      email: user.email,
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// LOGIN
export const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      console.log("user not found!");
      return res.status(400).json({
        message: "Invalid credentials",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({
        message: "Invalid credentials",
      });
    }

    res.status(200).json({
      _id: user._id,
      name: user.name,
      username: user.username,
      email: user.email,
      age: user.age,
      gender: user.gender,
      height: user.height,
      weight: user.weight,
      activityLevel: user.activityLevel,
      goals: user.goals,
      profileImage: user.profileImage,
      token: generateToken(user._id),
    });
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// GET CURRENT USER
export const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");

    res.status(200).json(user);
  } catch (error) {
    res.status(500).json({
      message: error.message,
    });
  }
};

// GOOGLE SIGN IN
export const googleAuth = async (req, res) => {
  try {
    const { idToken, accessToken, user: clientUser } = req.body;

    let googleUser = null;

    // 1. If idToken is provided, verify using Google OAuth client
    if (idToken) {
      try {
        const audiences = [
          process.env.GOOGLE_CLIENT_ID,
          process.env.GOOGLE_IOS_CLIENT_ID,
          process.env.GOOGLE_ANDROID_CLIENT_ID,
        ].filter(Boolean);

        const ticket = await googleClient.verifyIdToken({
          idToken,
          audience: audiences.length > 0 ? audiences : undefined,
        });
        const payload = ticket.getPayload();
        if (payload && payload.email) {
          googleUser = {
            googleId: payload.sub,
            email: payload.email,
            name: payload.name || payload.given_name || "FitNova Athlete",
            picture: payload.picture,
          };
        }
      } catch (err) {
        console.warn("Google idToken verification warning:", err.message);
      }
    }

    // 2. If accessToken is provided, query Google userinfo endpoint
    if (!googleUser && accessToken) {
      try {
        const userInfoRes = await fetch("https://www.googleapis.com/userinfo/v2/me", {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (userInfoRes.ok) {
          const profile = await userInfoRes.json();
          if (profile && profile.email) {
            googleUser = {
              googleId: profile.id,
              email: profile.email,
              name: profile.name || "FitNova Athlete",
              picture: profile.picture,
            };
          }
        }
      } catch (err) {
        console.warn("Google accessToken fetch warning:", err.message);
      }
    }

    // 3. Fallback to clientUser if provided with valid email
    if (!googleUser && clientUser && clientUser.email) {
      googleUser = {
        googleId: clientUser.id || clientUser.sub || `google_${Date.now()}`,
        email: clientUser.email,
        name: clientUser.name || "FitNova Athlete",
        picture: clientUser.picture || clientUser.photo,
      };
    }

    if (!googleUser || !googleUser.email) {
      return res.status(400).json({
        message: "Failed to authenticate with Google. Invalid or missing token.",
      });
    }

    const email = googleUser.email.toLowerCase().trim();

    // Find existing user by googleId or email
    let user = await User.findOne({
      $or: [{ googleId: googleUser.googleId }, { email }],
    });

    if (user) {
      let modified = false;
      if (!user.googleId && googleUser.googleId) {
        user.googleId = googleUser.googleId;
        modified = true;
      }
      if (!user.profileImage && googleUser.picture) {
        user.profileImage = googleUser.picture;
        modified = true;
      }
      if (modified) {
        await user.save();
      }
    } else {
      let baseUsername = email.split("@")[0].replace(/[^a-zA-Z0-9_]/g, "").slice(0, 15);
      if (baseUsername.length < 3) baseUsername = `user_${baseUsername}`;

      let uniqueUsername = baseUsername;
      let counter = 1;
      while (await User.findOne({ username: uniqueUsername })) {
        uniqueUsername = `${baseUsername.slice(0, 10)}_${counter}${Math.floor(10 + Math.random() * 90)}`;
        counter++;
      }

      user = await User.create({
        name: googleUser.name || "FitNova Athlete",
        username: uniqueUsername,
        email,
        googleId: googleUser.googleId,
        authProvider: "google",
        profileImage: googleUser.picture || "",
      });
    }

    res.status(200).json({
      _id: user._id,
      name: user.name,
      username: user.username,
      email: user.email,
      age: user.age,
      gender: user.gender,
      height: user.height,
      weight: user.weight,
      activityLevel: user.activityLevel,
      goals: user.goals,
      profileImage: user.profileImage,
      token: generateToken(user._id),
    });
  } catch (error) {
    console.error("googleAuth error:", error);
    res.status(500).json({
      message: error.message || "Internal server error during Google Sign-In",
    });
  }
};

// GOOGLE OAUTH CALLBACK PROXY (bridges HTTPS redirect_uri back to exp:// / custom scheme)
export const googleAuthCallback = (req, res) => {
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>FitNova — Completing Sign-In</title>
  <style>
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: #121417;
      color: #E8EAED;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      text-align: center;
      padding: 24px;
    }
    .card { max-width: 360px; width: 100%; }
    .btn {
      display: inline-block;
      margin-top: 16px;
      padding: 12px 24px;
      border-radius: 12px;
      background: #4285F4;
      color: #FFFFFF;
      text-decoration: none;
      font-weight: 600;
    }
    .err { color: #EA4335; }
  </style>
</head>
<body>
  <div class="card">
    <h2 id="title">Returning to FitNova...</h2>
    <p id="msg">Please wait while we finish signing you in.</p>
    <a id="fallback" class="btn" style="display:none;">Open FitNova</a>
  </div>
  <script>
    (function () {
      var hashParams = new URLSearchParams(window.location.hash ? window.location.hash.slice(1) : "");
      var queryParams = new URLSearchParams(window.location.search || "");
      var stateRaw = hashParams.get("state") || queryParams.get("state") || "";
      var redirectUrl = "";
      try {
        var parsed = JSON.parse(stateRaw);
        if (parsed && typeof parsed.r === "string") {
          redirectUrl = parsed.r;
        }
      } catch (e) {}

      var isAllowed = /^(exp:\\/\\/|fitnova:\\/\\/|https?:\\/\\/(localhost|127\\.0\\.0\\.1)(:\\d+)?(\\/|$))/i.test(redirectUrl);
      if (!isAllowed) {
        document.getElementById("title").textContent = "Invalid Redirect";
        document.getElementById("msg").textContent = "Could not verify the return destination for FitNova.";
        document.getElementById("msg").className = "err";
        return;
      }

      var out = new URLSearchParams();
      hashParams.forEach(function (v, k) { out.set(k, v); });
      queryParams.forEach(function (v, k) { if (!out.has(k)) out.set(k, v); });

      var sep = redirectUrl.indexOf("?") === -1 ? "?" : "&";
      var target = redirectUrl + sep + out.toString();

      var btn = document.getElementById("fallback");
      btn.href = target;
      btn.style.display = "inline-block";

      window.location.replace(target);
    })();
  </script>
</body>
</html>`;

  res.status(200).type("html").send(html);
};
