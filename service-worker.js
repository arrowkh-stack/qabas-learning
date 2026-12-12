const version='2026-12-12-qabas-shared-role-controls';
const cleanQuestionCrops=[
  './assets/assessment-questions/timss4math-source-ch1-19-graph.webp',
  './assets/assessment-questions/timss4math-source-memo2-measure-8-graph.webp',
  './assets/assessment-questions/timss4math-source-memo2-measure-11-graph.webp',
  './assets/assessment-questions/timss4math-source-memo2-shapes-5-graph.webp',
  './assets/assessment-questions/timss4science-source-g4s-paper-01-01-graph.webp',
  './assets/assessment-questions/timss4science-source-g4s-paper-01-03-graph.webp',
  './assets/assessment-questions/timss4science-source-g4s-paper-02-03-graph.webp',
  './assets/assessment-questions/timss4science-source-g4s-paper-03-07-graph.webp',
  './assets/assessment-questions/timss4science-source-g4s-timss-07-10-graph.webp',
  './assets/assessment-questions/timss8math-source-g8-digital-089-06-graph.webp',
  './assets/assessment-questions/timss8math-source-g8-digital-098-15-graph.webp',
  './assets/assessment-questions/timss8math-source-g8-digital-102-19-graph.webp',
  './assets/assessment-questions/timss8math-source-g8-digital-123-03-graph.webp',
  './assets/assessment-questions/timss8math-source-g8-digital-144-04-graph.webp',
  './assets/assessment-questions/timss8math-source-g8-digital-145-05-graph.webp',
  './assets/assessment-questions/timss8math-source-g8-digital-154-14-graph.webp',
  './assets/assessment-questions/timss8math-source-g8-digital-157-17-graph.webp',
  './assets/assessment-questions/timss8math-source-g8-digital-177-15-graph.webp',
  './assets/assessment-questions/timss8math-source-g8-digital-179-17-graph.webp',
  './assets/assessment-questions/timss8math-source-g8-digital-203-10-graph.webp',
  './assets/assessment-questions/timss8math-source-g8-digital-209-16-graph.webp',
  './assets/assessment-questions/timss8math-source-g8-digital-211-18-graph.webp',
  './assets/assessment-questions/timss8math-source-g8-digital-213-20-graph.webp',
  './assets/assessment-questions/timss8math-source-g8-digital-215-01-graph.webp',
  './assets/assessment-questions/timss8math-source-g8-digital-217-03-graph.webp',
  './assets/assessment-questions/timss8math-source-g8-digital-226-12-graph.webp',
  './assets/assessment-questions/timss8math-source-g8-digital-232-18-graph.webp',
  './assets/assessment-questions/timss8math-source-g8-digital-233-19-graph.webp',
  './assets/assessment-questions/timss8science-source-guide-52-45-graph.webp',
  './assets/assessment-questions/timss8science-source-paper-21-1-graph.webp',
  './assets/assessment-questions/timss8science-source-paper-31-2-graph.webp',
];
const prefix='qabas:'+self.registration.scope+':';
const cacheName=prefix+version;
const paths=["./qabas-visual-v2.css?v=1","./qabas-visual-v2.js?v=1","./qabas-role-ui.js?v=visual-v2","./assets/visual-v2/icons/assessment.webp","./assets/visual-v2/icons/microscope.webp","./assets/visual-v2/icons/science.webp","./assets/visual-v2/icons/awards.webp","./assets/visual-v2/icons/progress.webp","./assets/visual-v2/icons/classes.webp","./assets/visual-v2/icons/math.webp","./assets/visual-v2/icons/reports.webp","./assets/visual-v2/icons/privacy.webp","./assets/visual-v2/icons/question-bank.webp","./assets/visual-v2/icons/lessons.webp","./assets/visual-v2/icons/daily.webp","./assets/visual-v2/icons/labs.webp","./assets/visual-v2/icons/diagnostic.webp","./assets/visual-v2/icons/family.webp","./assets/visual-v2/icons/games.webp","./assets/visual-v2/mascot/encourage.webp","./assets/visual-v2/mascot/explain.webp","./assets/visual-v2/mascot/celebrate.webp","./assets/visual-v2/mascot/organise.webp","./assets/visual-v2/mascot/game.webp","./assets/visual-v2/mascot/analyse.webp","./assets/visual-v2/mascot/read.webp","./assets/visual-v2/mascot/think.webp","./assets/visual-v2/mascot/explore.webp","./assets/visual-v2/mascot/experiment.webp","./assets/visual-v2/mascot/welcome.webp","./assets/visual-v2/mascot/family.webp",'./qabas-action-dialog.css','./qabas-action-dialog.js','./','./qabas-icons.js?v=actions','./qabas-icons.css?v=teacher-role','./icons/qabas-icon-family.webp','./icons/teacher-role.webp','./index.html','./assessment-official-sources.js?v=verified-items','./institution.html','./institution.js?v=actions','./institution.css?v=footer', './qabas-floating-navigation.css','./qabas-floating-navigation.js',
  './qabas-navigation.js','./qabas-question-source.css','./qabas-question-source.js?v=verified-items','./qabas-question-view.css','./qabas-question-view.js','./qabas-question-instructions.js','./qabas-learning-feedback.js','./qabas-question-visuals.css','./qabas-question-visuals.js?v=actions','./qabas-media-layout.js','./qabas-question-display-marks.js','./qabas-mastery.js?v=exam-finish','./qabas-mastery.js?v=training-plan','./qabas-diagnostics.js?v=actions','./qabas-diagnostics.css?v=training-plan','./qabas-print.css?v=table-colors','./qabas-print.css?v=training-plan','./qabas-footer.js?v=educational-output','./qabas-theme.js?v=role-home','./qabas-theme.css','./qabas-text.js','./qabas-text.js?v=numeric-grading','./qabas-practice-cycle.js','./qabas-roles.css?v=ux','./qabas-roles.css?v=mastery-card','./qabas-cards.css','./qabas-cards.css?v=vision-page','./qabas-pdf-name.js?v=filenames','./qabas-document.js?v=actions','./qabas-document.css?v=student-identity','./qabas-print-game.js?v=table-colors','./icons/timss-2027.webp','./offline.html','./manifest.webmanifest','./icons/qabas-print-mark.svg','./games/number-treasures.html','./games/play-runtime.js','./games/play-runtime.css','./games/game-header.css','./qabas-science-games.js?v=play-repair','./games/science.css?v=play-repair',
  './icons/pwa/favicon-16.png','./icons/pwa/favicon-32.png','./icons/pwa/qabas-app-180.png','./icons/pwa/qabas-app-192.png','./icons/pwa/qabas-app-512.png','./icons/pwa/qabas-app-maskable-512.png',
  './icons/role-teacher.svg','./icons/role-parent.svg','./icons/role-student.svg','./icons/learning-companion.svg',
  './icons/map-teacher-tools.svg','./icons/map-vision.svg','./icons/map-grade-four.svg',
  './icons/map-timss.svg','./icons/map-grade-eight.svg','./icons/map-teacher-guide.svg',
  './games/bahrain-knowledge-drive.html','./qabas-icons.js?v=drive-resume','./games/drive-audio.js?v=drive-resume','./games/drive-session.js?v=drive-resume','./qabas-science-games.js?v=drive-resume','./qabas-progress-data.js?v=drive-resume','./qabas-install.js?v=card-layout','./qabas-install.css',
  './docs/curriculum-icon-gallery.html','./docs/curriculum-icon-audit.json','./labs/identity.js','./labs/models.mjs','./labs/catalog.mjs','./labs/review.mjs?v=game-classification','./labs/report.mjs?v=axes','./labs/report-model.mjs','./labs/report.css?v=live-labs','./labs/visuals.mjs','./labs/prism.mjs','./labs/learn.mjs','./labs/expansion-content.mjs','./labs/expansion-lessons.mjs','./labs/expansion-models.mjs','./labs/expansion-visuals.mjs','./labs/review.css','./labs/spatial-models.mjs','./labs/spatial-view.mjs','./labs/spatial-renderer.mjs','./labs/spatial-turtle.mjs','./labs/oxygen-route.mjs',
  './labs/science-photos/marsh.webp','./labs/science-photos/turtle.webp','./labs/science-photos/seastar.webp','./labs/science-photos/mushroom.webp','./labs/science-photos/fossil.webp','./labs/anatomy/digestive.webp','./labs/cell-photos/leaf.webp','./labs/cell-photos/cheek.webp',
  './labs/science-photos/meniscus.webp','./labs/science-photos/indicator.webp','./labs/science-photos/convex.webp',
  './labs/planet-photos/sun.webp','./labs/planet-photos/mercury.webp','./labs/planet-photos/venus.webp','./labs/planet-photos/earth.webp','./labs/planet-photos/mars.webp','./labs/planet-photos/jupiter.webp','./labs/planet-photos/saturn.webp','./labs/planet-photos/uranus.webp','./labs/planet-photos/neptune.webp',
  './qabas-progress-data.js?v=live-labs','./qabas-progress-view.js?v=actions','./qabas-progress.css','./qabas-family.js?v=actions','./qabas-science-games.js?v=actions','./games/science-bank.js?v=science-games','./games/science.css?v=science-games','./qabas-family.css?v=table-colors','./icons/qabas-curriculum-units.webp',
  './qabas-report-pdf.js?v=documents','./qabas-report-pdf.js?v=training-plan','./qabas-print.js?v=documents',
  './qabas-question-source.js','./qabas-mastery.js?v=cognitive-performance','./qabas-progress-data.js?v=cognitive-performance',
  './qabas-vector-pdf.js?v=documents','./vendor/educational-pdf/pdfkit.js','./vendor/educational-pdf/bidi.js',
  './vendor/educational-pdf/svg-to-pdfkit.js','./fonts/NotoSansSymbols2-PDF.ttf',
  './vendor/educational-pdf/harfbuzz-module.js?defer=1','./vendor/educational-pdf/harfbuzz.js','./vendor/educational-pdf/harfbuzz.wasm',
  './fonts/pdf/PlexBody.ttf','./fonts/pdf/PlexStrong.ttf','./fonts/pdf/KufiHeading.ttf',
  './qabas-privacy-data.js?v=mastery','./qabas-privacy.js?v=actions','./qabas-privacy.css?v=simple-privacy',
  "./fonts/fonts.css","./fonts/ibm-plex-sans-arabic-arabic-400.woff2","./fonts/ibm-plex-sans-arabic-arabic-500.woff2","./fonts/ibm-plex-sans-arabic-arabic-600.woff2","./fonts/ibm-plex-sans-arabic-arabic-700.woff2","./fonts/ibm-plex-sans-arabic-latin-400.woff2","./fonts/ibm-plex-sans-arabic-latin-500.woff2","./fonts/ibm-plex-sans-arabic-latin-600.woff2","./fonts/ibm-plex-sans-arabic-latin-700.woff2","./fonts/ibm-plex-sans-arabic-latin-ext-400.woff2","./fonts/ibm-plex-sans-arabic-latin-ext-500.woff2","./fonts/ibm-plex-sans-arabic-latin-ext-600.woff2","./fonts/ibm-plex-sans-arabic-latin-ext-700.woff2","./fonts/ibm-plex-sans-latin-400.woff2","./fonts/ibm-plex-sans-latin-ext-400.woff2","./fonts/noto-kufi-arabic-arabic-600.woff2","./fonts/noto-kufi-arabic-latin-600.woff2","./fonts/noto-kufi-arabic-latin-ext-600.woff2"];
paths.push(
  './qabas-roles.js?v=home-priorities','./qabas-role-ui.js?v=home-priorities','./qabas-roles.css?v=home-priorities',
  './qabas-family.js?v=home-priorities','./qabas-family.css?v=role-journeys','./qabas-class-report-ui.js?v=student-identity','./qabas-class-reports.css?v=role-journeys',
  './qabas-report.js?v=footer-report','./qabas-report.css?v=footer-report','./qabas-roles.js?v=footer-report',
  './qabas-role-ui.js?v=footer-report','./qabas-footer.css?v=footer-report',
  './labs/card-icons.mjs','./labs/curriculum-alignment.mjs','./labs/direct-tools.mjs','./labs/lab-identity.mjs',
  './labs/lab-sound.mjs','./labs/living-lab.mjs','./labs/motion-timeline.mjs','./labs/report.mjs?v=live-labs','./labs/inference-domain.mjs','./labs/review.css?v=live-labs',
  './labs/review.mjs','./labs/scene-update.mjs','./labs/science-photos/elodea-water.webp','./labs/water-lab.mjs',
  './labs/water-state.mjs','./labs/wave-motion.mjs','./qabas-approved-extra-math-items.js','./qabas-approved-textbook-science-items.js',
  './qabas-mastery.js?v=qualified-progress','./qabas-class-progress.js?v=intervention-followup','./qabas-class-progress-view.js?v=intervention-followup',
  './qabas-report-transfer.js?v=pending-match','./qabas-report-export.js?v=qualified-progress',
  './qabas-class-reports.js?v=pending-match','./qabas-class-report-ui.js?v=intervention-followup','./qabas-class-reports.css?v=intervention-followup',
  './vendor/pdf-reader/pdf.min.mjs','./vendor/pdf-reader/pdf.worker.min.mjs','./qabas-report-pdf.js?v=class-reports',
  './qabas-report-transfer.js?v=class-reports','./qabas-report-export.js?v=class-reports',
  './qabas-report-pdf.js?v=qualified-progress','./qabas-vector-pdf.js?v=qualified-progress','./qabas-vector-pdf.js?v=class-reports','./qabas-print-game.js?v=student-identity','./qabas-family.js?v=class-reports',
  './labs/review.mjs?v=class-reports','./labs/report.mjs?v=class-reports',
  './qabas-cards.css?v=card-layout','./qabas-document.js?v=student-identity','./qabas-educational-sources.js','./qabas-family.js?v=path-priorities',
  './qabas-g4-algebra-reference-items.js','./qabas-g4-data-reference-items.js','./qabas-g4-multiplication-reference-items.js','./qabas-g4-science-reference-items.js',
  './qabas-g7-reference-items.js','./qabas-icons.css?v=lab-cards','./qabas-icons.js?v=lab-cards','./qabas-pdf-name.js?v=student-identity',
  './qabas-question-source.css?v=unified-sources','./qabas-question-source.js?v=unified-sources','./qabas-report-pdf.js?v=unified-sources','./qabas-reviewed-source-items.js'
);
paths.push('./qabas-progress-report.js','./qabas-print.js?v=journey-report','./qabas-print.css?v=journey-report',
  './qabas-report-pdf.js?v=journey-report','./qabas-document.js?v=journey-report','./qabas-family.js?v=journey-report','./qabas-family.css?v=journey-report');
paths.push('./qabas-cards.css?v=progress-layout','./qabas-diagnostics.js?v=progress-layout','./qabas-family.css?v=progress-layout','./qabas-progress-report.js?v=progress-layout');
paths.push('./qabas-cards.css?v=bank-hierarchy','./qabas-theme.css?v=bank-hierarchy');
paths.push('./qabas-cards.css?v=balanced-cards','./qabas-family.css?v=balanced-cards','./qabas-progress-report.js?v=balanced-cards',
  './labs/review.css?v=balanced-cards','./labs/review.mjs?v=navigation-restoration','./qabas-diagnostics.css?v=balanced-cards');
paths.push('./qabas-roles.js?v=daily-copy','./qabas-cards.css?v=route-pairs');
paths.push('./qabas-icons.js?v=subject-icons','./qabas-family.js?v=subject-icons');
paths.push('./qabas-diagnostics.css?v=mastery-map','./qabas-roles.js?v=mastery-map');
paths.push('./qabas-diagnostics.js?v=workspace','./qabas-diagnostics.css?v=workspace');
paths.push('./qabas-roles.js?v=family-dashboard','./qabas-family.js?v=family-dashboard','./qabas-family.css?v=family-dashboard','./qabas-cards.css?v=family-dashboard','./qabas-diagnostics.js?v=family-dashboard');
paths.push('./qabas-roles.js?v=teacher-navigation','./qabas-role-ui.js?v=teacher-navigation','./qabas-roles.css?v=teacher-navigation');
paths.push('./qabas-curriculum-icons.js','./icons/qabas-topic-icons.webp',
  './qabas-icons.js?v=curriculum-icons','./qabas-icons.css?v=curriculum-icons','./qabas-diagnostics.js?v=semantic-icons',
  './qabas-diagnostics.css?v=curriculum-icons','./qabas-family.js?v=curriculum-icons','./qabas-roles.js?v=curriculum-icons',
  './qabas-progress-report.js?v=curriculum-icons','./labs/review.mjs?v=curriculum-icons','./labs/card-icons.mjs?v=curriculum-icons');
paths.push('./qabas-choices.js?v=choice-circles','./qabas-choices.css?v=choice-circles',
  './qabas-report.css?v=choice-circles','./qabas-report.js?v=choice-circles','./qabas-report-pdf.js?v=choice-circles',
  './qabas-vector-pdf.js?v=choice-circles','./qabas-print-game.js?v=choice-circles');
paths.push('./qabas-curriculum-art.js?v=semantic-icons','./qabas-curriculum-icons.js?v=semantic-icons',
  './qabas-icons.js?v=semantic-icons','./qabas-icons.css?v=semantic-icons','./qabas-progress-report.js?v=semantic-icons',
  './labs/review.mjs?v=semantic-icons','./labs/review.mjs?v=water-card','./labs/card-icons.mjs?v=semantic-icons','./labs/lab-identity.mjs?v=semantic-icons');
paths.push('./qabas-question-view.js?v=answer-slots','./qabas-question-view.css?v=answer-slots',
  './qabas-report-pdf.js?v=answer-slots','./qabas-vector-pdf.js?v=answer-slots',
  './qabas-print-game.js?v=answer-slots','./qabas-report.js?v=answer-slots');
paths.push('./qabas-question-view.js?v=arithmetic-order','./qabas-question-view.css?v=arithmetic-order');
paths.push('./qabas-report-pdf.js?v=svg-labels','./qabas-vector-pdf.js?v=svg-labels');
paths.push('./assessment-official-sources.js?v=clean-crops','./labs/review.css?v=clean-crops',...cleanQuestionCrops);
paths.push('./qabas-cards.css?v=ordered-card-grid','./labs/review.css?v=ordered-card-grid','./labs/review.mjs?v=ordered-card-grid');
paths.push('./qabas-diagnostics.css?v=companion-directory','./labs/review.mjs?v=companion-directory',
  './qabas-learn-master.js?v=companion-directory');
paths.push('./qabas-learn-master.css?v=learning-journey','./qabas-learn-master.js?v=learning-journey');
paths.push('./qabas-learn-master.js?v=place-value','./qabas-question-view.js?v=place-value','./qabas-question-view.css?v=place-value',
  './qabas-report-pdf.js?v=place-value','./qabas-vector-pdf.js?v=place-value');
paths.push('./qabas-learn-master.js?v=arabic-labels','./qabas-question-visuals.js?v=arabic-labels','./qabas-report-pdf.js?v=arabic-labels',
  './qabas-vector-pdf.js?v=arabic-labels','./vendor/educational-pdf/svg-to-pdfkit.js?v=arabic-labels');
paths.push('./qabas-icons.js?v=functional-actions','./qabas-action-dialog.js?v=functional-actions',
  './qabas-action-dialog.css?v=functional-actions','./qabas-question-view.js?v=functional-actions','./qabas-document.js?v=functional-actions');
paths.push('./qabas-icons.js?v=session-icons','./qabas-action-dialog.js?v=session-icons');
paths.push('./qabas-action-dialog.js?v=direct-session-controls','./qabas-action-dialog.css?v=direct-session-controls');
paths.push('./qabas-learn-master.js?v=learning-evidence','./qabas-learn-master.css?v=learning-evidence');
paths.push('./qabas-study-plan.js','./qabas-family.js?v=learning-evidence','./qabas-diagnostics.js?v=learning-evidence','./qabas-diagnostics.css?v=learning-evidence');
paths.push('./qabas-visual-v2.css?v=coverage','./qabas-visual-v2.js?v=coverage');
paths.push('./assets/visual-v2/places/bahrain-fort.webp','./labs/review.mjs?v=visual-v2');
paths.push('./qabas-visual-v2.css?v=visual-v3','./qabas-visual-v2.js?v=visual-v3','./qabas-diagnostics.js?v=visual-v3',
  './qabas-learn-master.js?v=visual-v3','./labs/review.mjs?v=visual-v3');
paths.push('./qabas-visual-v2.css?v=learning-v4','./qabas-family.js?v=learning-v4','./qabas-study-plan.js?v=learning-v4',
  './qabas-class-progress-view.js?v=learning-v4','./qabas-class-report-ui.js?v=learning-v4','./qabas-mastery.js?v=learning-v4');
paths.push('./games/scenery.js','./assets/visual-v2/places/pearling-coast.webp','./assets/visual-v2/mascot/reviewing.webp');
paths.push('./games/game-intro.css','./assets/visual-v2/mascot/driver.webp','./assets/visual-v2/mascot/treasure.webp',
  './assets/visual-v2/game-stages/drive-2.webp','./assets/visual-v2/game-stages/drive-4.webp',
  './assets/visual-v2/game-stages/drive-5.webp','./assets/visual-v2/game-stages/drive-6.webp',
  './assets/visual-v2/game-stages/treasures-2.webp','./assets/visual-v2/game-stages/treasures-4.webp',
  './assets/visual-v2/game-stages/treasures-5.webp','./assets/visual-v2/game-stages/treasures-6.webp');
paths.push('./qabas-activity-focus.js','./labs/review.mjs?v=learning-integration','./qabas-print-game.js?v=learning-integration');
paths.push('./qabas-learn-master.js?v=lesson-concepts','./qabas-diagnostics.css?v=lesson-concepts','./qabas-learn-master.css?v=concept-contrast');
paths.push('./qabas-action-dialog.js?v=single-action-icon','./qabas-action-dialog.css?v=single-action-icon',
  './qabas-role-ui.js?v=single-action-icon','./qabas-roles.css?v=single-action-icon');
paths.push('./qabas-curriculum-directory.js?v=visual-system','./qabas-curriculum-directory.css?v=visual-system',
  './qabas-cards.css?v=visual-system','./qabas-diagnostics.css?v=visual-system',
  './qabas-diagnostics.js?v=visual-system','./qabas-learn-master.js?v=visual-system','./qabas-learn-master.css?v=visual-system');
paths.push('./qabas-curriculum-directory.js','./qabas-curriculum-directory.css','./qabas-diagnostics.css?v=shared-directory',
  './qabas-action-dialog.js?v=shared-directory','./labs/review.css?v=shared-directory','./labs/review.mjs?v=shared-directory');
paths.push('./qabas-phone-layout.css');
paths.push('./qabas-learn-master.css?v=lesson-library','./qabas-learn-master-lessons.js?v=lesson-library-batch-06','./qabas-learn-master.js?v=lesson-library-batch-06',
  './qabas-print.js?v=summary-cards','./qabas-report-pdf.js?v=summary-cards','./qabas-report-pdf.js?v=lesson-library-batch-04',
  './qabas-diagnostics.js?v=learn-master','./qabas-privacy-data.js?v=learn-master','./qabas-family.js?v=learn-master');
const assets=new Set(paths.map(path=>new URL(path,self.registration.scope).href));
for(const file of ['qabas-class-progress.js','qabas-class-progress-view.js','qabas-class-report-ui.js','qabas-class-reports.js','qabas-class-reports.css','qabas-family.js']){
  assets.add(new URL(file+'?v=impact-v7-report',self.registration.scope).href);
}
assets.add(new URL('docs/qabas-v7-field-kit.html',self.registration.scope).href);
assets.add(new URL('institution.js?v=institution-v10',self.registration.scope).href);
assets.add(new URL('qabas-science-games.js?v=touch-guide',self.registration.scope).href);
assets.add(new URL('games/play-runtime.css?v=touch-guide',self.registration.scope).href);
assets.add(new URL('qabas-learn-master.css?v=rounding-contrast',self.registration.scope).href);
for(const entry of ['qabas-report.js?v=field-v9','qabas-school-guide.js?v=field-v9',
  'docs/qabas-v9-field-kit.html','docs/QABAS-FIELD-PILOT-V9-AR.md']){
  assets.add(new URL(entry,self.registration.scope).href);
}
for(const file of ['qabas-navigation.js','qabas-roles.js','qabas-family.js','qabas-family.css','qabas-class-progress.js',
  'qabas-class-report-ui.js','qabas-school-guide.js','qabas-curriculum-directory.js','labs/review.mjs']){
  assets.add(new URL(file+'?v=quality-v8',self.registration.scope).href);
}
for(const file of ['qabas-roles.js','qabas-role-ui.js','qabas-school-guide.js','qabas-privacy.js','qabas-cards.css','qabas-report-transfer.js']){
  assets.add(new URL(file+'?v=readiness-v6',self.registration.scope).href);
}
for(const path of ['student.jpg','teacher.jpg','parent.jpg']){
  assets.add(new URL('assets/school-guides/'+path,self.registration.scope).href);
}
assets.add(new URL('docs/QABAS-SCHOOL-PLAYBOOK-AR.md',self.registration.scope).href);
for(const file of ['pdf.min.mjs','pdf.worker.min.mjs']){
  assets.add(new URL('vendor/pdf-reader/'+file+'?v=6.2.108',self.registration.scope).href);
}
assets.add(new URL('icons/bahrain-official-crest.webp',self.registration.scope).href);
for(const file of ['qabas-navigation.js','qabas-cards.css','qabas-family.js','qabas-class-report-ui.js','qabas-role-ui.js',
  'qabas-theme.js','qabas-theme.css']){
  assets.add(new URL(file+'?v=quality-v5',self.registration.scope).href);
}
const staticFiles=new Map();
const cacheKeys=new Map();
const indexPage=new URL('index.html',self.registration.scope).href;
const lessonVersion=/^lesson-summaries\/timss[48](?:math|science)\/\d+-\d+(?:\.json\?v=2026-12-10-lesson-concepts|\.(?:json|pdf)\?v=2026-12-08-arabic-labels)$/;
const isLessonAsset=href=>href.startsWith(self.registration.scope)&&lessonVersion.test(href.slice(self.registration.scope.length));
for(const href of assets){
  const url=new URL(href);
  // The static host serves the same file for these release markers.
  const name=href===indexPage?self.registration.scope:
    url.searchParams.size===1&&url.searchParams.has('v')?url.origin+url.pathname:href;
  cacheKeys.set(href,name);
  staticFiles.set(name,href);
}
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(cacheName);
    const bundles=[...staticFiles.entries()];
    for(let index=0;index<bundles.length;index+=16){
      await Promise.all(bundles.slice(index,index+16).map(async ([key,href])=>{
        const request=new Request(href,{cache:'reload'});
        const response=await fetch(request);
        if(!response.ok)throw new Error('Cannot precache '+request.url+': '+response.status);
        await cache.put(new Request(key),response);
      }));
    }
  })());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    const previous=(await caches.keys()).filter(key=>key.startsWith(prefix)&&key!==cacheName);
    const current=await caches.open(cacheName);
    for(const key of previous.reverse()){
      const cache=await caches.open(key);
      for(const request of await cache.keys()){
        if(!isLessonAsset(request.url)||await current.match(request))continue;
        const response=await cache.match(request);
        if(response?.ok)await current.put(request,response).catch(()=>{});
      }
      await caches.delete(key);
    }
    await self.clients.claim();
  })());
});
self.addEventListener('message',event=>{
  if (event.data==='QB_ACTIVATE') event.waitUntil(self.skipWaiting());
});
self.addEventListener('fetch',event=>{
  const request=event.request, url=new URL(request.url);
  url.hash='';
  const known=assets.has(url.href);
  const lessonAsset=isLessonAsset(url.href);
  if (request.method!=='GET' || (!known && !lessonAsset && (request.mode!=='navigate' || !url.href.startsWith(self.registration.scope)))) return;
  event.respondWith((async()=>{
    const stored=entry=>{
      const href=entry.url??entry.href??entry;
      return caches.match(cacheKeys.get(href)??href,{cacheName});
    };
    if (lessonAsset && request.mode!=='navigate') {
      const cached=await stored(request);
      if(cached) return cached;
      const response=await fetch(request);
      if(response.ok&&/application\/(?:json|pdf)|text\/json/.test(response.headers.get('content-type')||'')) {
        try { await (await caches.open(cacheName)).put(request,response.clone()); } catch {}
      }
      return response;
    }
    if (request.mode!=='navigate') return (await stored(url.href)) || fetch(request);
    const plain=new URL(url.pathname,url);
    // The active worker serves its own documents with their matching scripts.
    // A game can still read its grade and semester from the original URL.
    const bundledDocument=assets.has(plain.href)&&(plain.href===self.registration.scope||plain.pathname.endsWith('.html'));
    const localPage=async()=>await stored(request)||(bundledDocument?await stored(plain):null);
    if(bundledDocument){
      const cached=await localPage();
      if(cached)return cached;
    }
    try {
      const response=await fetch(request);
      if (!response.ok) return (await localPage()) || response;
      return response;
    } catch {
      return (await localPage()) || (await stored(new URL('./offline.html',self.registration.scope)));
    }
  })());
});
