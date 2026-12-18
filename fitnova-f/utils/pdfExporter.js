import { Alert, Share } from 'react-native';

const escapeHtml = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const exportPlanToPDF = async (plan, userName = 'FitNova Athlete') => {
  try {
    let printModule = null;
    let sharingModule = null;
    let fileSystemModule = null;

    try {
      printModule = require('expo-print');
      sharingModule = require('expo-sharing');
    } catch (e) {
      console.log('PDF export modules loading warning:', e);
    }

    try {
      fileSystemModule = require('expo-file-system');
    } catch (e) {
      console.log('FileSystem module loading warning:', e);
    }

    const htmlContent = generatePlanHTML(plan, userName);

    const sanitizedPlanName = (plan.name || 'Workout_Plan')
      .replace(/[^a-zA-Z0-9_\-\s]/g, '')
      .trim()
      .replace(/\s+/g, '_');

    const sanitizedUserName = (userName || 'Athlete')
      .replace(/[^a-zA-Z0-9_\-\s]/g, '')
      .trim()
      .replace(/\s+/g, '_');

    const pdfFileName = `${sanitizedPlanName}-${sanitizedUserName}.pdf`;

    if (printModule && printModule.printToFileAsync) {
      const { uri } = await printModule.printToFileAsync({
        html: htmlContent,
        base64: false,
        margins: {
          top: 28,
          bottom: 28,
          left: 18,
          right: 18,
        },
      });

      let targetUri = uri;

      if (fileSystemModule && fileSystemModule.cacheDirectory && fileSystemModule.moveAsync) {
        try {
          const namedUri = `${fileSystemModule.cacheDirectory}${pdfFileName}`;
          await fileSystemModule.moveAsync({
            from: uri,
            to: namedUri,
          });
          targetUri = namedUri;
        } catch (fsErr) {
          console.log('Could not rename PDF file, using default URI:', fsErr);
        }
      }

      if (sharingModule && (await sharingModule.isAvailableAsync())) {
        await sharingModule.shareAsync(targetUri, {
          UTI: 'com.adobe.pdf',
          mimeType: 'application/pdf',
          dialogTitle: pdfFileName,
        });
      } else {
        Alert.alert('PDF Exported', `"${pdfFileName}" saved to device.`);
      }
    } else {
      const plainText = generatePlainTextPlan(plan);
      await Share.share({
        title: `${plan.name} Workout Plan`,
        message: plainText,
      });
    }
  } catch (error) {
    console.error('PDF Export Error:', error);
    Alert.alert('Export Failed', error.message || 'Could not export workout plan.');
  }
};

const generatePlanHTML = (plan, userName) => {
  const days = plan.days || [];
  const totalExercises = days.reduce(
    (sum, d) => sum + (d.isRestDay ? 0 : d.exercises?.length || 0),
    0
  );
  const totalSets = days.reduce(
    (sum, d) =>
      sum +
      (d.isRestDay
        ? 0
        : (d.exercises || []).reduce((exSum, ex) => exSum + (Number(ex.sets) || 0), 0)),
    0
  );
  const trainingDays = days.filter((d) => !d.isRestDay).length;
  const restDays = days.length - trainingDays;

  const daysHTML = days
    .map((day) => {
      if (day.isRestDay) {
        return `
          <div class="day-card rest-card">
            <div class="rest-row">
              <div class="day-left">
                <span class="day-pill rest-pill">DAY ${day.dayNumber}</span>
                <span class="day-title">${escapeHtml(day.title || 'Rest & Recovery')}</span>
              </div>
              <span class="rest-note">Active recovery • Hydrate &amp; rebuild</span>
            </div>
          </div>
        `;
      }

      const exercises = day.exercises || [];
      const exercisesRows =
        exercises.length > 0
          ? exercises
            .map(
              (ex, idx) => `
          <tr>
            <td class="num-col">${idx + 1}</td>
            <td>
              <div class="ex-name">${escapeHtml(ex.name)}</div>
              <div class="ex-meta">${escapeHtml(ex.bodyPart || ex.targetMuscle || 'General')}${ex.notes ? ` &bull; ${escapeHtml(ex.notes)}` : ''
                }</div>
            </td>
            <td class="center strong">${escapeHtml(String(ex.sets || 3))} &times; ${escapeHtml(
                  String(ex.reps || '10-12')
                )}</td>
            <td class="center muted">${escapeHtml(String(ex.restTime || 60))}s</td>
          </tr>
        `
            )
            .join('')
          : `
          <tr>
            <td colspan="4" class="empty-row">No exercises added for this day.</td>
          </tr>
        `;

      const musclesLabel = (day.targetMuscles || []).join(' · ');

      return `
        <div class="day-card">
          <div class="day-header">
            <div class="day-left">
              <span class="day-pill">DAY ${day.dayNumber}</span>
              <span class="day-title">${escapeHtml(day.title)}</span>
            </div>
            ${musclesLabel ? `<span class="muscles-text">${escapeHtml(musclesLabel)}</span>` : ''}
          </div>
          <table class="exercise-table">
            <thead>
              <tr>
                <th style="width: 6%;">#</th>
                <th style="width: 58%;">Exercise</th>
                <th class="center" style="width: 22%;">Sets &times; Reps</th>
                <th class="center" style="width: 14%;">Rest</th>
              </tr>
            </thead>
            <tbody>
              ${exercisesRows}
            </tbody>
          </table>
        </div>
      `;
    })
    .join('');

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8" />
        <title>${escapeHtml(plan.name)} - ${escapeHtml(userName)}</title>
        <style>
          @page {
            size: A4;
            margin: 22mm 15mm;
          }
          * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
          }
          body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
            background: #FFFFFF;
            color: #0F172A;
            font-size: 11.5px;
            line-height: 1.45;
            padding: 16px 20px;
          }
          .topbar {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding-bottom: 10px;
            border-bottom: 1px solid #E2E8F0;
            margin-bottom: 16px;
          }
          .brand {
            font-size: 13px;
            font-weight: 800;
            letter-spacing: 2px;
            color: #2D9CDB;
            text-transform: uppercase;
          }
          .athlete {
            font-size: 11px;
            color: #64748B;
            font-weight: 500;
          }
          .athlete strong {
            color: #0F172A;
            font-weight: 700;
          }
          .hero {
            margin-bottom: 18px;
          }
          .plan-title {
            font-size: 22px;
            font-weight: 800;
            color: #0F172A;
            letter-spacing: -0.3px;
          }
          .plan-desc {
            margin-top: 4px;
            font-size: 11.5px;
            color: #64748B;
          }
          .summary-strip {
            display: flex;
            gap: 10px;
            margin-top: 12px;
          }
          .stat-chip {
            background: #F8FAFC;
            border: 1px solid #E2E8F0;
            border-radius: 8px;
            padding: 6px 12px;
          }
          .stat-label {
            font-size: 9px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.8px;
            color: #64748B;
          }
          .stat-val {
            font-size: 12px;
            font-weight: 700;
            color: #0F172A;
            margin-top: 1px;
          }
          .days-list {
            display: block;
          }
          .day-card {
            border: 1px solid #E2E8F0;
            border-radius: 10px;
            margin-bottom: 14px;
            break-inside: avoid;
            page-break-inside: avoid;
            background: #FFFFFF;
          }
          .rest-card {
            background: #F8FAFC;
            border-style: dashed;
          }
          .rest-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 10px 14px;
          }
          .rest-note {
            font-size: 11px;
            color: #64748B;
            font-weight: 500;
          }
          .day-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 10px 14px;
            background: #F8FAFC;
            border-bottom: 1px solid #E2E8F0;
            border-top-left-radius: 9px;
            border-top-right-radius: 9px;
          }
          .day-left {
            display: flex;
            align-items: center;
            gap: 8px;
          }
          .day-pill {
            background: #2D9CDB;
            color: #FFFFFF;
            font-size: 9.5px;
            font-weight: 800;
            letter-spacing: 0.6px;
            padding: 3px 8px;
            border-radius: 6px;
          }
          .rest-pill {
            background: #94A3B8;
          }
          .day-title {
            font-size: 13px;
            font-weight: 700;
            color: #0F172A;
          }
          .muscles-text {
            font-size: 10.5px;
            font-weight: 600;
            color: #64748B;
          }
          .exercise-table {
            width: 100%;
            border-collapse: collapse;
          }
          .exercise-table th {
            font-size: 9.5px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.6px;
            color: #64748B;
            text-align: left;
            padding: 7px 14px;
            border-bottom: 1px solid #E2E8F0;
            background: #FFFFFF;
          }
          .exercise-table td {
            padding: 8px 14px;
            border-bottom: 1px solid #F1F5F9;
            vertical-align: middle;
          }
          .exercise-table tr:last-child td {
            border-bottom: none;
          }
          .num-col {
            color: #94A3B8;
            font-weight: 700;
            font-size: 10.5px;
          }
          .ex-name {
            font-weight: 700;
            font-size: 11.5px;
            color: #0F172A;
          }
          .ex-meta {
            font-size: 10px;
            color: #64748B;
            margin-top: 1px;
          }
          .center {
            text-align: center !important;
          }
          .strong {
            font-weight: 700;
            color: #0F172A;
          }
          .muted {
            color: #64748B;
            font-weight: 600;
          }
          .empty-row {
            text-align: center;
            color: #94A3B8;
            font-style: italic;
            padding: 12px;
          }
          .footer {
            margin-top: 18px;
            padding-top: 10px;
            border-top: 1px solid #E2E8F0;
            display: flex;
            justify-content: space-between;
            font-size: 9.5px;
            color: #94A3B8;
          }
        </style>
      </head>
      <body>
        <div class="topbar">
          <div class="brand">FitNova</div>
          <div class="athlete">Prepared by <strong>${escapeHtml(userName)}</strong></div>
        </div>

        <div class="hero">
          <h1 class="plan-title">${escapeHtml(plan.name)}</h1>
          ${plan.description ? `<p class="plan-desc">${escapeHtml(plan.description)}</p>` : ''}
          <div class="summary-strip">
            <div class="stat-chip">
              <div class="stat-label">Goal</div>
              <div class="stat-val">${escapeHtml(plan.goal || 'Build Muscle')}</div>
            </div>
            <div class="stat-chip">
              <div class="stat-label">Schedule</div>
              <div class="stat-val">${trainingDays} Training / ${restDays} Rest</div>
            </div>
            <div class="stat-chip">
              <div class="stat-label">Exercises</div>
              <div class="stat-val">${totalExercises} Total</div>
            </div>
            <div class="stat-chip">
              <div class="stat-label">Volume</div>
              <div class="stat-val">${totalSets} Sets</div>
            </div>
          </div>
        </div>

        <div class="days-list">
          ${daysHTML}
        </div>

        <div class="footer">
          <span>FitNova Training Plan</span>
          <span>Train consistently. Track every rep.</span>
        </div>
      </body>
    </html>
  `;
};

const generatePlainTextPlan = (plan) => {
  let text = `FITNOVA WORKOUT PLAN: ${plan.name}\n`;
  text += `Goal: ${plan.goal || 'Build Muscle'} | Split: ${plan.splitDays || plan.days?.length} Days\n\n`;

  (plan.days || []).forEach((day) => {
    text += `--- Day ${day.dayNumber}: ${day.title} ---\n`;
    if (day.isRestDay) {
      text += `Rest & Recovery Day\n\n`;
    } else {
      (day.exercises || []).forEach((ex, idx) => {
        text += `${idx + 1}. ${ex.name} - ${ex.sets} x ${ex.reps} (${ex.restTime || 60}s rest)\n`;
      });
      text += `\n`;
    }
  });

  return text;
};
