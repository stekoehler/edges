# EDGES copy catalog

*Generated 2026-07-25 by `app/scripts/export-copy-catalog.ts`. Do not hand-edit — regenerate after code changes.*

**Review workflow:** edit `COPY_CATALOG.tsv` in a spreadsheet (`proposed_replacement` column), then apply in source. Re-run export to verify drift.

**Total strings:** 585

## welcome (4)

| ID | Kind | Source | Text |
|----|------|--------|------|
| C0429 | heading | `app/src/lib/components/studio/WelcomeScreen.svelte:13` | EDGES |
| C0430 | hint | `app/src/lib/components/studio/WelcomeScreen.svelte:14` | Start a new program or open an existing package. |
| C0431 | button | `app/src/lib/components/studio/WelcomeScreen.svelte:20` | Loading sample… |
| C0432 | button | `app/src/lib/components/studio/WelcomeScreen.svelte:20` | Open sample program |

## chrome (35)

| ID | Kind | Source | Text |
|----|------|--------|------|
| C0001 | hint | `app/src/App.svelte:698` | Drag {placeLabel} on rink to position · Esc to cancel {#if physicsHint} · {physicsHint.message} {/if} {:else if pathDrawing} {pathDrawEditing ? 'Editing' : 'Drawing'} path for {pathDrawLabel} · Esc to cancel {:else if placementMsg} {placementMsg} {:else if timelineMsg} {timelineMsg} {:else if shareMessage} {shareMessage} {:else if shareError} {shareError} {:else if chapterView} Chapter · {chapterView.label} ({chapterView.startSec.toFixed(0)}–{chapterView.endSec.toFixed(0)}s) {:else if editingTitle && doc} {:else if doc} {doc.meta?.title ?? 'Untitled program'} {#if saveStatus === 'saving'} · Saving… {:else if saveStatus === 'saved' && saveAt} · Saved {formatVersionWhen(saveAt)} {:else if saveStatus === 'error'} · Save failed {/if} {#if packageWarn} · {packageWarn} {/if} {#if musicWarn} · {musicWarn} {/if} {:else} No program open {/if} {/snippet} (versionsOpen = false)} /> (musicBeatOpen = false)} /> {#snippet extra()} Discard undo history and saved versions {#if clearProgramDiscardRecovery} Recovery will be permanently removed from this device. |
| C0002 | button | `app/src/App.svelte:707` | Editing |
| C0003 | button | `app/src/App.svelte:707` | Drawing |
| C0004 | hint | `app/src/App.svelte:707` | {pathDrawEditing ? 'Editing' : 'Drawing'} path for {pathDrawLabel} · Esc to cancel |
| C0005 | hint | `app/src/App.svelte:709` | {placementMsg} |
| C0006 | hint | `app/src/App.svelte:717` | Chapter · {chapterView.label} ({chapterView.startSec.toFixed(0)}–{chapterView.endSec.toFixed(0)}s) |
| C0007 | label | `app/src/App.svelte:725` | Program title |
| C0008 | attribute | `app/src/App.svelte:728` | Click to rename |
| C0009 | attribute | `app/src/App.svelte:759` | Clear program? |
| C0010 | dialog | `app/src/App.svelte:761` | Clear program |
| C0011 | dialog | `app/src/App.svelte:762` | Cancel |
| C0012 | attribute | `app/src/App.svelte:861` | Timeline |
| C0013 | attribute | `app/src/App.svelte:899` | Protocol |
| C0014 | attribute | `app/src/App.svelte:917` | Context |
| C0015 | attribute | `app/src/App.svelte:935` | Design |
| C0262 | label | `app/src/lib/components/studio/EditMenu.svelte:28` | Edit |
| C0263 | attribute | `app/src/lib/components/studio/EditMenu.svelte:37` | Remove ice positions and blade paths. Elements stay in protocol and timeline. |
| C0287 | label | `app/src/lib/components/studio/PaneLayoutSegmentControl.svelte:26` | Pane layout |
| C0285 | button | `app/src/lib/components/studio/PaneLayoutSegmentControl.svelte:35` | Fixed |
| C0286 | button | `app/src/lib/components/studio/PaneLayoutSegmentControl.svelte:35` | Floating |
| C0299 | label | `app/src/lib/components/studio/ProgramMenu.svelte:92` | File |
| C0293 | button | `app/src/lib/components/studio/ProgramMenu.svelte:106` | Embed audio in shared package |
| C0294 | button | `app/src/lib/components/studio/ProgramMenu.svelte:106` | Attach music to enable |
| C0295 | button | `app/src/lib/components/studio/ProgramMenu.svelte:118` | Embed athlete profile in shared package |
| C0296 | button | `app/src/lib/components/studio/ProgramMenu.svelte:118` | Load athlete profile to enable |
| C0297 | button | `app/src/lib/components/studio/ProgramMenu.svelte:130` | Preparing… |
| C0298 | button | `app/src/lib/components/studio/ProgramMenu.svelte:130` | Share .edges |
| C0300 | label | `app/src/lib/components/studio/ProgramSegmentControl.svelte:42` | Program segment |
| C0306 | attribute | `app/src/lib/components/studio/StudioTopBar.svelte:74` | Settings (⌘,) |
| C0307 | label | `app/src/lib/components/studio/StudioTopBar.svelte:75` | Settings |
| C0427 | label | `app/src/lib/components/studio/VersionHistoryPanel.svelte:74` | Version history |
| C0426 | heading | `app/src/lib/components/studio/VersionHistoryPanel.svelte:77` | Version history |
| C0428 | label | `app/src/lib/components/studio/VersionHistoryPanel.svelte:88` | Close |
| C0424 | hint | `app/src/lib/components/studio/VersionHistoryPanel.svelte:92` | Loading… |
| C0425 | hint | `app/src/lib/components/studio/VersionHistoryPanel.svelte:96` | No earlier versions yet — keep editing and they'll appear here. |

## context-athlete (20)

| ID | Kind | Source | Text |
|----|------|--------|------|
| C0080 | button | `app/src/lib/components/athlete/AthleteConsentSection.svelte:22` | Granted |
| C0081 | button | `app/src/lib/components/athlete/AthleteConsentSection.svelte:22` | Required |
| C0082 | attribute | `app/src/lib/components/athlete/AthleteConsentSection.svelte:39` | Personalization consent |
| C0083 | hint | `app/src/lib/components/athlete/AthleteLevelPanel.svelte:99` | Pick a jurisdiction and level to suggest PCS targets, or set your own in Design. |
| C0084 | hint | `app/src/lib/components/athlete/AthleteLevelPanel.svelte:107` | Adjust PCS in Design. Element requirements on the Program tab use the same level. |
| C0090 | label | `app/src/lib/components/athlete/AthletePathRosterPanel.svelte:90` | Path and roster |
| C0086 | button | `app/src/lib/components/athlete/AthletePathRosterPanel.svelte:96` | Linked to ISU category above |
| C0087 | button | `app/src/lib/components/athlete/AthletePathRosterPanel.svelte:96` | Resolve from jurisdiction and level |
| C0088 | button | `app/src/lib/components/athlete/AthletePathRosterPanel.svelte:114` | Custom glide speed (0.1 m/s steps) |
| C0089 | button | `app/src/lib/components/athlete/AthletePathRosterPanel.svelte:114` | Resolved from preset |
| C0085 | hint | `app/src/lib/components/athlete/AthletePathRosterPanel.svelte:134` | {#if designSpeedMismatch} Open program uses {formatDecimal(programGlideMps, 1)} m/s — profile is {formatDecimal(resolvedGlide, 1)} m/s. Use the recapture control above when you want the program to match. {:else if glideLinkedToIsu} Glide speed follows ISU category ({sentenceCase(isuLevelLabel)}). Choose custom to override. {:else} Glide speed is captured on the program at creation; success rate applies when you mark repertoire known. {/if} {#if !rosterPersonalized} Success rate is locked until consent is attested above. {/if} |
| C0108 | attribute | `app/src/lib/components/athlete/RosterEditor.svelte:78` | Jumps |
| C0109 | attribute | `app/src/lib/components/athlete/RosterEditor.svelte:89` | Spins |
| C0110 | attribute | `app/src/lib/components/athlete/RosterEditor.svelte:93` | Steps |
| C0111 | label | `app/src/lib/components/athlete/RosterMatrixCell.svelte:67` | Success rate for ${code} |
| C0112 | label | `app/src/lib/components/athlete/RosterViewToggle.svelte:9` | Roster view |
| C0062 | attribute | `app/src/lib/components/AthletePane.svelte:193` | Age ${MIN_ATHLETE_AGE}–${MAX_ATHLETE_AGE} |
| C0063 | attribute | `app/src/lib/components/AthletePane.svelte:231` | Known elements |
| C0060 | hint | `app/src/lib/components/AthletePane.svelte:248` | Capture athlete info and known repertoire — or import a profile JSON. |
| C0061 | hint | `app/src/lib/components/AthletePane.svelte:249` | Capture athlete info and known repertoire — or import a profile JSON. |

## context-program (17)

| ID | Kind | Source | Text |
|----|------|--------|------|
| C0091 | hint | `app/src/lib/components/athlete/ProgramNotesField.svelte:41` | Program-wide notes — ideation and handoff. Use timeline notes for specific moments. |
| C0092 | placeholder | `app/src/lib/components/athlete/ProgramNotesField.svelte:48` | Add program notes… |
| C0093 | label | `app/src/lib/components/athlete/ProgramNotesField.svelte:49` | Program notes |
| C0094 | hint | `app/src/lib/components/athlete/ProgramSettingsPanel.svelte:145` | Competition context for this program. Short / Free is in the top bar; requirements category follows skater level on the Athlete tab. |
| C0102 | label | `app/src/lib/components/athlete/ProgramSettingsPanel.svelte:152` | Program segment |
| C0095 | hint | `app/src/lib/components/athlete/ProgramSettingsPanel.svelte:171` | {doc.discipline === 'pairs' ? 'Pairs' : 'Ice dance'} scoring is not supported yet — switch to Singles for compliance and score forecast. |
| C0100 | button | `app/src/lib/components/athlete/ProgramSettingsPanel.svelte:172` | Pairs |
| C0101 | button | `app/src/lib/components/athlete/ProgramSettingsPanel.svelte:172` | Ice dance |
| C0103 | attribute | `app/src/lib/components/athlete/ProgramSettingsPanel.svelte:185` | Pairs scoring not yet supported |
| C0104 | attribute | `app/src/lib/components/athlete/ProgramSettingsPanel.svelte:192` | Ice dance scoring not yet supported |
| C0096 | hint | `app/src/lib/components/athlete/ProgramSettingsPanel.svelte:257` | Profile {status.resolvedId} is not registered — compliance checks will fail until a matching file is added to data/profiles/ and manifest.json. |
| C0097 | hint | `app/src/lib/components/athlete/ProgramSettingsPanel.svelte:276` | {attachedOverlay.label} — {customProfileRuleCount(attachedOverlay)} rule{customProfileRuleCount(attachedOverlay) === 1 ? '' : 's'}. openSettings('compliance')}>Edit in Settings |
| C0098 | hint | `app/src/lib/components/athlete/ProgramSettingsPanel.svelte:282` | Auto mode re-resolves when skater level, segment, gender, or season changes. Manual profile list is filtered by discipline. |
| C0099 | hint | `app/src/lib/components/athlete/ProgramSettingsPanel.svelte:291` | Open or create a program to edit competition settings. |
| C0105 | attribute | `app/src/lib/components/athlete/ProgramSettingsPanel.svelte:296` | Change competition context? |
| C0106 | dialog | `app/src/lib/components/athlete/ProgramSettingsPanel.svelte:298` | Continue |
| C0107 | dialog | `app/src/lib/components/athlete/ProgramSettingsPanel.svelte:299` | Cancel |

## design (71)

| ID | Kind | Source | Text |
|----|------|--------|------|
| C0068 | dialog | `app/src/lib/components/BuilderPane.svelte:195` | Placing at marked spot on ice — pick from Roster or Stage below |
| C0064 | button | `app/src/lib/components/BuilderPane.svelte:205` | replace-ready |
| C0065 | button | `app/src/lib/components/BuilderPane.svelte:205` | physics-info |
| C0069 | label | `app/src/lib/components/BuilderPane.svelte:276` | Replace mode active |
| C0070 | attribute | `app/src/lib/components/BuilderPane.svelte:277` | Element swap in progress |
| C0071 | attribute | `app/src/lib/components/BuilderPane.svelte:290` | Draw blade path for selected event (draft until Save) |
| C0066 | button | `app/src/lib/components/BuilderPane.svelte:292` | Cancel draw |
| C0067 | button | `app/src/lib/components/BuilderPane.svelte:292` | Draw path |
| C0113 | label | `app/src/lib/components/design/DecimalStepper.svelte:110` | Decrease {ariaLabel} |
| C0114 | label | `app/src/lib/components/design/DecimalStepper.svelte:137` | Increase {ariaLabel} |
| C0115 | label | `app/src/lib/components/design/ElementBuilder.svelte:80` | Axel |
| C0116 | label | `app/src/lib/components/design/ElementBuilder.svelte:81` | Toe |
| C0117 | label | `app/src/lib/components/design/ElementBuilder.svelte:82` | Salchow |
| C0118 | label | `app/src/lib/components/design/ElementBuilder.svelte:83` | Loop |
| C0119 | label | `app/src/lib/components/design/ElementBuilder.svelte:84` | Flip |
| C0120 | label | `app/src/lib/components/design/ElementBuilder.svelte:85` | Lutz |
| C0121 | label | `app/src/lib/components/design/ElementBuilder.svelte:86` | Euler |
| C0122 | label | `app/src/lib/components/design/ElementBuilder.svelte:89` | USp |
| C0123 | hint | `app/src/lib/components/design/ElementBuilder.svelte:89` | Upright |
| C0124 | label | `app/src/lib/components/design/ElementBuilder.svelte:90` | LSp |
| C0125 | hint | `app/src/lib/components/design/ElementBuilder.svelte:90` | Layback |
| C0126 | label | `app/src/lib/components/design/ElementBuilder.svelte:91` | CSp |
| C0127 | hint | `app/src/lib/components/design/ElementBuilder.svelte:91` | Camel |
| C0128 | label | `app/src/lib/components/design/ElementBuilder.svelte:92` | SSp |
| C0129 | hint | `app/src/lib/components/design/ElementBuilder.svelte:92` | Sit |
| C0130 | label | `app/src/lib/components/design/ElementBuilder.svelte:93` | CoSp |
| C0131 | hint | `app/src/lib/components/design/ElementBuilder.svelte:93` | Combo |
| C0132 | attribute | `app/src/lib/components/design/ElementBuilder.svelte:330` | Drag onto the rink · click to pick up again |
| C0133 | attribute | `app/src/lib/components/design/ElementBuilder.svelte:349` | Replace the selected element |
| C0134 | attribute | `app/src/lib/components/design/ElementBuilder.svelte:371` | Rotations (0–4) |
| C0135 | label | `app/src/lib/components/design/ElementBuilder.svelte:375` | Jump type |
| C0136 | attribute | `app/src/lib/components/design/ElementBuilder.svelte:393` | Remove last jump from combination |
| C0137 | attribute | `app/src/lib/components/design/ElementBuilder.svelte:397` | Add jump to combination |
| C0138 | attribute | `app/src/lib/components/design/ElementBuilder.svelte:424` | Fly-in |
| C0139 | attribute | `app/src/lib/components/design/ElementBuilder.svelte:432` | Change foot |
| C0140 | label | `app/src/lib/components/design/ElementBuilder.svelte:481` | Step builder mode |
| C0141 | label | `app/src/lib/components/design/ElementBuilder.svelte:505` | Sequence type |
| C0142 | label | `app/src/lib/components/design/ElementBuilder.svelte:519` | Sequence level |
| C0143 | label | `app/src/lib/components/design/ElementBuilder.svelte:533` | Detail family |
| C0144 | label | `app/src/lib/components/design/ElementBuilder.svelte:554` | Detail codes |
| C0149 | attribute | `app/src/lib/components/design/ElementEditor.svelte:217` | From catalogue |
| C0150 | attribute | `app/src/lib/components/design/ElementEditor.svelte:231` | GOE in 0.25 steps from −5 to +5 |
| C0151 | attribute | `app/src/lib/components/design/ElementEditor.svelte:248` | Start (seconds) |
| C0152 | attribute | `app/src/lib/components/design/ElementEditor.svelte:265` | Duration (seconds) |
| C0145 | button | `app/src/lib/components/design/ElementEditor.svelte:302` | Edit path |
| C0146 | button | `app/src/lib/components/design/ElementEditor.svelte:302` | Draw path |
| C0147 | button | `app/src/lib/components/design/ElementEditor.svelte:308` | Remove blade path |
| C0148 | button | `app/src/lib/components/design/ElementEditor.svelte:308` | No path to remove |
| C0153 | attribute | `app/src/lib/components/design/ElementEditor.svelte:313` | Delete event |
| C0154 | button | `app/src/lib/components/design/ExpressionBuilder.svelte:214` | Pick beat… |
| C0155 | button | `app/src/lib/components/design/ExpressionBuilder.svelte:214` | Pick pose… |
| C0156 | label | `app/src/lib/components/design/ExpressionBuilder.svelte:221` | Expression type |
| C0157 | label | `app/src/lib/components/design/ExpressionBuilder.svelte:257` | Expression catalogue |
| C0158 | placeholder | `app/src/lib/components/design/ExpressionBuilder.svelte:277` | Custom label |
| C0159 | attribute | `app/src/lib/components/design/ExpressionBuilder.svelte:278` | Optional custom beat label |
| C0160 | attribute | `app/src/lib/components/design/ExpressionBuilder.svelte:301` | Duration in 0.5s steps |
| C0161 | label | `app/src/lib/components/design/ExpressionBuilder.svelte:352` | Expression catalogue |
| C0162 | placeholder | `app/src/lib/components/design/ExpressionBuilder.svelte:371` | e.g. Opening suspension |
| C0163 | attribute | `app/src/lib/components/design/ExpressionBuilder.svelte:405` | Drag onto the rink |
| C0165 | heading | `app/src/lib/components/design/PcsTab.svelte:87` | Program component score |
| C0166 | attribute | `app/src/lib/components/design/PcsTab.svelte:106` | Segment factor — type to override |
| C0167 | attribute | `app/src/lib/components/design/PcsTab.svelte:120` | Step ±0.05 or type an exact value |
| C0168 | attribute | `app/src/lib/components/design/PcsTab.svelte:135` | Step ±0.05 or type an exact value |
| C0169 | attribute | `app/src/lib/components/design/PcsTab.svelte:150` | Step ±0.05 or type an exact value |
| C0164 | hint | `app/src/lib/components/design/PcsTab.svelte:157` | Load an athlete profile to edit PCS baseline. |
| C0170 | button | `app/src/lib/components/design/RosterTab.svelte:99` | No spins in roster |
| C0171 | button | `app/src/lib/components/design/RosterTab.svelte:99` | No steps in roster |
| C0174 | label | `app/src/lib/components/design/RosterTab.svelte:105` | Roster type |
| C0175 | label | `app/src/lib/components/design/RosterTab.svelte:143` | Roster elements |
| C0172 | button | `app/src/lib/components/design/RosterTab.svelte:152` | Apply to selection |
| C0173 | button | `app/src/lib/components/design/RosterTab.svelte:152` | Stage for placement |

## protocol (8)

| ID | Kind | Source | Text |
|----|------|--------|------|
| C0073 | button | `app/src/lib/components/ProtocolPanel.svelte:389` | derived from turns |
| C0074 | button | `app/src/lib/components/ProtocolPanel.svelte:389` | derived from moves |
| C0072 | hint | `app/src/lib/components/ProtocolPanel.svelte:422` | Click a protocol row to inspect and get optimizer suggestions. {/if} {#if findings.length} {#if baseFindings.length} Base profile (ISU) |
| C0075 | hint | `app/src/lib/components/ProtocolPanel.svelte:422` | Click a protocol row to inspect and get optimizer suggestions. |
| C0076 | attribute | `app/src/lib/components/ProtocolPanel.svelte:428` | Score forecast |
| C0077 | attribute | `app/src/lib/components/ProtocolPanel.svelte:432` | Optimizer advisor |
| C0078 | attribute | `app/src/lib/components/ProtocolPanel.svelte:443` | Ice coverage |
| C0079 | attribute | `app/src/lib/components/ProtocolPanel.svelte:452` | Compliance |

## rink (8)

| ID | Kind | Source | Text |
|----|------|--------|------|
| C0272 | attribute | `app/src/lib/components/studio/IceCoverageSection.svelte:64` | {ICE_ZONE_LABELS[zone]} — {pct(coverage.zoneTime[zone])} |
| C0288 | button | `app/src/lib/components/studio/PathDrawHud.svelte:62` | Editing path |
| C0289 | button | `app/src/lib/components/studio/PathDrawHud.svelte:62` | Drawing path |
| C0292 | label | `app/src/lib/components/studio/ProgramMap.svelte:508` | Program map |
| C0290 | button | `app/src/lib/components/studio/ProgramMap.svelte:524` | var(--ink) |
| C0291 | button | `app/src/lib/components/studio/ProgramMap.svelte:524` | var(--accent-teal) |
| C0301 | hint | `app/src/lib/components/studio/RinkContextMenu.svelte:437` | Right-click an element to edit · build in design bar to place |
| C0302 | label | `app/src/lib/components/studio/RinkSheet.svelte:30` | ISU figure skating rink 60 by 30 meters |

## timeline (25)

| ID | Kind | Source | Text |
|----|------|--------|------|
| C0252 | label | `app/src/lib/components/studio/ChapterCreateDialog.svelte:95` | Add chapter |
| C0253 | placeholder | `app/src/lib/components/studio/ChapterCreateDialog.svelte:107` | Chapter name |
| C0278 | label | `app/src/lib/components/studio/MusicBeatPanel.svelte:130` | Music beat map editor |
| C0273 | heading | `app/src/lib/components/studio/MusicBeatPanel.svelte:133` | Music grid |
| C0274 | heading | `app/src/lib/components/studio/MusicBeatPanel.svelte:139` | Beat map |
| C0276 | button | `app/src/lib/components/studio/MusicBeatPanel.svelte:141` | Suggesting… |
| C0277 | button | `app/src/lib/components/studio/MusicBeatPanel.svelte:141` | Suggest beats |
| C0275 | heading | `app/src/lib/components/studio/MusicBeatPanel.svelte:223` | Phrases |
| C0281 | attribute | `app/src/lib/components/studio/MusicControls.svelte:73` | Attach music file |
| C0279 | button | `app/src/lib/components/studio/MusicControls.svelte:74` | Attach |
| C0280 | button | `app/src/lib/components/studio/MusicControls.svelte:74` | Music |
| C0282 | label | `app/src/lib/components/studio/MusicManageMenu.svelte:53` | Music |
| C0283 | label | `app/src/lib/components/studio/NoteCreateDialog.svelte:105` | Add note |
| C0284 | placeholder | `app/src/lib/components/studio/NoteCreateDialog.svelte:117` | Coach note |
| C0405 | attribute | `app/src/lib/components/studio/TrackTimeline.svelte:684` | Add chapter at playhead |
| C0406 | attribute | `app/src/lib/components/studio/TrackTimeline.svelte:686` | Show full program |
| C0407 | attribute | `app/src/lib/components/studio/TrackTimeline.svelte:701` | Compile selected turns into a step sequence |
| C0408 | attribute | `app/src/lib/components/studio/TrackTimeline.svelte:711` | Compile selected choreo moves into ChSq1 |
| C0409 | attribute | `app/src/lib/components/studio/TrackTimeline.svelte:724` | Add note at playhead |
| C0410 | attribute | `app/src/lib/components/studio/TrackTimeline.svelte:736` | Overlay bar/beat grid on waveform |
| C0411 | attribute | `app/src/lib/components/studio/TrackTimeline.svelte:822` | Next placement at {formatTimelineSec(nextInsertSec)} |
| C0412 | attribute | `app/src/lib/components/studio/TrackTimeline.svelte:838` | {chapter.label} — click to focus · drag edges to resize · right-click to edit |
| C0413 | attribute | `app/src/lib/components/studio/TrackTimeline.svelte:900` | {clip.bodyPreview} — drag to retime · right-click to edit |
| C0414 | attribute | `app/src/lib/components/studio/TrackTimeline.svelte:920` | {clip.label} — shift+click to multi-select · drag to move · drag edges to resize · right-click menu |
| C0415 | attribute | `app/src/lib/components/studio/TrackTimeline.svelte:968` | {clip.label} — click to edit |

## settings-shell (16)

| ID | Kind | Source | Text |
|----|------|--------|------|
| C0532 | label | `app/src/lib/studio/settingsShell.ts:35` | Personalization |
| C0533 | hint | `app/src/lib/studio/settingsShell.ts:36` | Rink display, heatmap overlay, and timeline glide blocking. |
| C0534 | label | `app/src/lib/studio/settingsShell.ts:42` | Timeline & Music |
| C0535 | hint | `app/src/lib/studio/settingsShell.ts:43` | Duration defaults and snap-to-beat will live here. Beat grid stays on the timeline header. |
| C0536 | label | `app/src/lib/studio/settingsShell.ts:49` | Studio |
| C0537 | hint | `app/src/lib/studio/settingsShell.ts:50` | Reset studio display prefs (see Personalization for controls). |
| C0538 | label | `app/src/lib/studio/settingsShell.ts:56` | Layout |
| C0539 | hint | `app/src/lib/studio/settingsShell.ts:57` | Pane mode, dock splits, and floating layout reset. Fixed/Floating quick toggle stays in the top bar. |
| C0540 | label | `app/src/lib/studio/settingsShell.ts:63` | Appearance |
| C0541 | hint | `app/src/lib/studio/settingsShell.ts:64` | Themes, swatches, corners, and saved looks. |
| C0542 | label | `app/src/lib/studio/settingsShell.ts:70` | Glyphs |
| C0543 | hint | `app/src/lib/studio/settingsShell.ts:71` | Rink marker shapes per element type (timeline keeps text labels in v1). |
| C0544 | label | `app/src/lib/studio/settingsShell.ts:77` | Data |
| C0545 | hint | `app/src/lib/studio/settingsShell.ts:78` | Athlete data source, profile import, and demo profile. |
| C0546 | label | `app/src/lib/studio/settingsShell.ts:84` | Compliance |
| C0547 | hint | `app/src/lib/studio/settingsShell.ts:85` | ISU profile sign-off and custom profile library — see docs/COMPLIANCE_PLAN.md. |

## settings (76)

| ID | Kind | Source | Text |
|----|------|--------|------|
| C0246 | label | `app/src/lib/components/settings/athleteProfileOptions.ts:2` | Coach (manual entry) |
| C0247 | config | `app/src/lib/components/settings/athleteProfileOptions.ts:2` | coach-manual |
| C0248 | label | `app/src/lib/components/settings/athleteProfileOptions.ts:3` | Protocol import |
| C0249 | config | `app/src/lib/components/settings/athleteProfileOptions.ts:3` | protocol:DM2026 |
| C0250 | label | `app/src/lib/components/settings/athleteProfileOptions.ts:4` | DEU-S registry |
| C0251 | config | `app/src/lib/components/settings/athleteProfileOptions.ts:4` | deu-s.de |
| C0177 | attribute | `app/src/lib/components/settings/ComplianceCustomMode.svelte:155` | Library |
| C0176 | hint | `app/src/lib/components/settings/ComplianceCustomMode.svelte:156` | Custom profiles are partial rule sets that stack on the ISU base profile. Edit here; attach on the Program tab. |
| C0178 | label | `app/src/lib/components/settings/ComplianceCustomMode.svelte:164` | Custom profiles |
| C0179 | attribute | `app/src/lib/components/settings/ComplianceCustomMode.svelte:208` | Jumps |
| C0180 | attribute | `app/src/lib/components/settings/ComplianceCustomMode.svelte:214` | Mandatory |
| C0181 | attribute | `app/src/lib/components/settings/ComplianceCustomMode.svelte:231` | Block |
| C0182 | attribute | `app/src/lib/components/settings/ComplianceCustomMode.svelte:251` | Rules |
| C0183 | label | `app/src/lib/components/settings/ComplianceCustomMode.svelte:259` | Add rule |
| C0184 | attribute | `app/src/lib/components/settings/ComplianceCustomMode.svelte:300` | Delete custom profile? |
| C0185 | dialog | `app/src/lib/components/settings/ComplianceCustomMode.svelte:304` | Delete |
| C0186 | dialog | `app/src/lib/components/settings/ComplianceCustomMode.svelte:305` | Cancel |
| C0191 | label | `app/src/lib/components/settings/ComplianceProfilesMode.svelte:31` | Overview |
| C0192 | label | `app/src/lib/components/settings/ComplianceProfilesMode.svelte:32` | Duration |
| C0193 | label | `app/src/lib/components/settings/ComplianceProfilesMode.svelte:33` | Jumps |
| C0194 | label | `app/src/lib/components/settings/ComplianceProfilesMode.svelte:34` | Spins |
| C0195 | label | `app/src/lib/components/settings/ComplianceProfilesMode.svelte:35` | Sequences |
| C0196 | label | `app/src/lib/components/settings/ComplianceProfilesMode.svelte:36` | Elements |
| C0197 | label | `app/src/lib/components/settings/ComplianceProfilesMode.svelte:37` | Not permitted |
| C0198 | attribute | `app/src/lib/components/settings/ComplianceProfilesMode.svelte:140` | Filters |
| C0199 | attribute | `app/src/lib/components/settings/ComplianceProfilesMode.svelte:179` | Bundled profiles ({filteredProfiles.length}) |
| C0200 | label | `app/src/lib/components/settings/ComplianceProfilesMode.svelte:180` | Requirements profiles |
| C0187 | button | `app/src/lib/components/settings/ComplianceProfilesMode.svelte:195` | signed off |
| C0201 | label | `app/src/lib/components/settings/ComplianceProfilesMode.svelte:216` | Profile dimensions |
| C0202 | attribute | `app/src/lib/components/settings/ComplianceProfilesMode.svelte:327` | Gold fixtures |
| C0188 | button | `app/src/lib/components/settings/ComplianceProfilesMode.svelte:343` | non-compliant |
| C0203 | attribute | `app/src/lib/components/settings/ComplianceProfilesMode.svelte:360` | Sign-off |
| C0189 | button | `app/src/lib/components/settings/ComplianceProfilesMode.svelte:363` | Signed off |
| C0190 | button | `app/src/lib/components/settings/ComplianceProfilesMode.svelte:363` | Pending |
| C0204 | placeholder | `app/src/lib/components/settings/ComplianceProfilesMode.svelte:371` | Handbook page refs, caveats… |
| C0205 | placeholder | `app/src/lib/components/settings/CustomProfileRuleRow.svelte:104` | m:ss |
| C0206 | placeholder | `app/src/lib/components/settings/CustomProfileRuleRow.svelte:145` | Shown in Protocol compliance list |
| C0207 | attribute | `app/src/lib/components/settings/JumpComplianceGrid.svelte:110` | Revolution count |
| C0208 | label | `app/src/lib/components/settings/SettingsCompliancePanel.svelte:17` | Compliance mode |
| C0209 | attribute | `app/src/lib/components/settings/SettingsDataPanel.svelte:48` | Athlete profile data |
| C0210 | label | `app/src/lib/components/settings/SettingsDataPanel.svelte:50` | Data source |
| C0211 | label | `app/src/lib/components/settings/SettingsDataPanel.svelte:73` | Attest consent when importing profile (otherwise personalization stays gated) |
| C0213 | attribute | `app/src/lib/components/settings/SettingsElementDurationOverrides.svelte:78` | Per-element overrides |
| C0214 | label | `app/src/lib/components/settings/SettingsElementDurationOverrides.svelte:88` | Add override |
| C0215 | label | `app/src/lib/components/settings/SettingsElementDurationOverrides.svelte:90` | Element type |
| C0216 | label | `app/src/lib/components/settings/SettingsElementDurationOverrides.svelte:95` | Element code |
| C0212 | hint | `app/src/lib/components/settings/SettingsElementDurationOverrides.svelte:158` | No per-element overrides — kind defaults apply. |
| C0217 | attribute | `app/src/lib/components/settings/SettingsGlyphsPanel.svelte:111` | Rink markers |
| C0218 | label | `app/src/lib/components/settings/SettingsGlyphsPanel.svelte:130` | Rink marker outline |
| C0219 | label | `app/src/lib/components/settings/SettingsGlyphsPanel.svelte:146` | Rink marker glow |
| C0220 | attribute | `app/src/lib/components/settings/SettingsGlyphsPanel.svelte:155` | Rink marker shapes |
| C0221 | label | `app/src/lib/components/settings/SettingsGlyphsPanel.svelte:189` | Shape for ${GLYPH_KIND_LABELS[kind]} |
| C0222 | label | `app/src/lib/components/settings/SettingsGlyphsPanel.svelte:200` | Shape color for ${GLYPH_KIND_LABELS[kind]} |
| C0223 | label | `app/src/lib/components/settings/SettingsGlyphsPanel.svelte:215` | Unicode symbol for ${GLYPH_KIND_LABELS[kind]} |
| C0224 | label | `app/src/lib/components/settings/SettingsGlyphsPanel.svelte:221` | Symbol color for ${GLYPH_KIND_LABELS[kind]} |
| C0225 | button | `app/src/lib/components/settings/SettingsLayoutPanel.svelte:14` | Floating |
| C0226 | button | `app/src/lib/components/settings/SettingsLayoutPanel.svelte:14` | Fixed (docked) |
| C0227 | attribute | `app/src/lib/components/settings/SettingsLayoutPanel.svelte:20` | Pane layout |
| C0228 | attribute | `app/src/lib/components/settings/SettingsPersonalizationPanel.svelte:66` | Timeline warnings |
| C0229 | label | `app/src/lib/components/settings/SettingsPersonalizationPanel.svelte:68` | Block moves into path glide time |
| C0230 | attribute | `app/src/lib/components/settings/SettingsPersonalizationPanel.svelte:75` | Rink settings |
| C0231 | label | `app/src/lib/components/settings/SettingsPersonalizationPanel.svelte:78` | Show path markers |
| C0232 | label | `app/src/lib/components/settings/SettingsPersonalizationPanel.svelte:83` | Show element numbering |
| C0233 | label | `app/src/lib/components/settings/SettingsPersonalizationPanel.svelte:88` | Chapter colors on markers |
| C0234 | attribute | `app/src/lib/components/settings/SettingsPersonalizationPanel.svelte:100` | Heatmap settings |
| C0235 | label | `app/src/lib/components/settings/SettingsPersonalizationPanel.svelte:102` | Show coverage heatmap on rink |
| C0236 | attribute | `app/src/lib/components/settings/SettingsStudioPanel.svelte:22` | Studio display & timeline |
| C0237 | attribute | `app/src/lib/components/settings/SettingsTimelinePanel.svelte:42` | Default clip durations |
| C0238 | label | `app/src/lib/components/settings/SettingsTimelinePanel.svelte:46` | Element |
| C0239 | label | `app/src/lib/components/settings/SettingsTimelinePanel.svelte:59` | Step |
| C0240 | label | `app/src/lib/components/settings/SettingsTimelinePanel.svelte:72` | Theatrical |
| C0241 | label | `app/src/lib/components/settings/SettingsTimelinePanel.svelte:85` | Choreo |
| C0242 | label | `app/src/lib/components/settings/SettingsTimelinePanel.svelte:98` | Pose |
| C0243 | label | `app/src/lib/components/settings/SettingsTimelinePanel.svelte:111` | Container |
| C0244 | attribute | `app/src/lib/components/settings/SettingsTimelinePanel.svelte:130` | Beat placement |
| C0245 | label | `app/src/lib/components/settings/SettingsTimelinePanel.svelte:134` | Snap placement to beat grid |

## settings-appearance (41)

| ID | Kind | Source | Text |
|----|------|--------|------|
| C0361 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:44` | Ice |
| C0362 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:45` | Text |
| C0363 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:46` | Neutral |
| C0364 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:47` | Elements |
| C0365 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:48` | Blade |
| C0366 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:49` | Notes |
| C0367 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:56` | UI tint |
| C0368 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:57` | UI accent |
| C0369 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:58` | Warn |
| C0370 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:59` | Success |
| C0371 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:60` | Error |
| C0372 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:61` | Links |
| C0357 | heading | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:166` | Themes |
| C0373 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:167` | Appearance mode |
| C0358 | heading | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:200` | Colors |
| C0374 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:201` | Appearance colors |
| C0375 | attribute | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:204` | {row.label} · {prefs.anchors[row.key]} |
| C0376 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:209` | {row.label} |
| C0377 | attribute | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:218` | {row.label} · {prefs.anchors[row.key]} |
| C0378 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:223` | {row.label} |
| C0379 | attribute | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:229` | {row.label} · {prefs.system[row.key]} |
| C0380 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:234` | {row.label} |
| C0359 | heading | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:245` | Saved appearances |
| C0354 | hint | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:262` | No saved appearances yet. |
| C0381 | placeholder | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:266` | Appearance name |
| C0360 | heading | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:276` | Corners |
| C0382 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:278` | Window corners |
| C0383 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:291` | Control corners |
| C0384 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:339` | Appearance mode |
| C0355 | hint | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:360` | Themes filter by mode. Advanced: swatches, saved looks, corners. |
| C0385 | attribute | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:378` | Advanced |
| C0386 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:381` | Program colors |
| C0387 | attribute | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:383` | {row.label} · {prefs.anchors[row.key]} |
| C0388 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:388` | {row.label} |
| C0389 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:399` | Studio UI colors |
| C0390 | attribute | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:402` | {row.label} · {prefs.anchors[row.key]} |
| C0391 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:407` | {row.label} |
| C0392 | attribute | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:413` | {row.label} · {prefs.system[row.key]} |
| C0393 | label | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:418` | {row.label} |
| C0356 | hint | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:446` | No saved appearances yet. |
| C0394 | placeholder | `app/src/lib/components/studio/ThemeAppearanceSection.svelte:450` | Appearance name |

## settings-dev (46)

| ID | Kind | Source | Text |
|----|------|--------|------|
| C0308 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:52` | Auto |
| C0309 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:53` | Shadow |
| C0310 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:54` | Glow |
| C0311 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:58` | None |
| C0312 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:59` | Glass |
| C0313 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:60` | Metal |
| C0314 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:61` | Irid |
| C0315 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:65` | Angle |
| C0316 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:66` | Hue |
| C0317 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:67` | Position |
| C0318 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:71` | Far |
| C0319 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:72` | Near |
| C0320 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:260` | Duplicate current |
| C0321 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:261` | Export JSON |
| C0322 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:262` | Import JSON |
| C0323 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:307` | Link pane header |
| C0324 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:315` | Link edge + highlight |
| C0325 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:325` | Blur |
| C0326 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:338` | Saturation |
| C0327 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:351` | Pane fill |
| C0328 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:364` | Pane header |
| C0329 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:383` | Border |
| C0330 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:396` | Edge tint |
| C0331 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:415` | Highlight |
| C0332 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:434` | Veil tint |
| C0333 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:447` | Ice depth |
| C0334 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:460` | Rink glow |
| C0335 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:474` | Pane glow |
| C0336 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:492` | Elevation style |
| C0337 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:508` | Gradient kind |
| C0338 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:525` | ΔL sweep |
| C0339 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:538` | Chroma |
| C0340 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:551` | Stops |
| C0341 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:570` | Chroma peak |
| C0342 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:583` | ΔHue |
| C0343 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:596` | Stops |
| C0344 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:615` | Grain |
| C0345 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:628` | Scale |
| C0346 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:641` | Specular |
| C0347 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:654` | Spec hard |
| C0348 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:667` | Edge rim |
| C0349 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:684` | Edge rim side |
| C0350 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:700` | Pointer |
| C0351 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:713` | Amb speed |
| C0352 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:726` | Amb ° |
| C0353 | label | `app/src/lib/components/studio/ThemeAppearanceDevPanel.svelte:743` | Pointer axis |

## settings-glyphs (32)

| ID | Kind | Source | Text |
|----|------|--------|------|
| C0488 | label | `app/src/lib/studio/glyphRegistry.ts:46` | Ice |
| C0489 | config | `app/src/lib/studio/glyphRegistry.ts:46` | , label:  |
| C0490 | config | `app/src/lib/studio/glyphRegistry.ts:46` | , cssVar:  |
| C0491 | label | `app/src/lib/studio/glyphRegistry.ts:47` | Text |
| C0492 | config | `app/src/lib/studio/glyphRegistry.ts:47` | , label:  |
| C0493 | config | `app/src/lib/studio/glyphRegistry.ts:47` | , cssVar:  |
| C0494 | label | `app/src/lib/studio/glyphRegistry.ts:48` | Neutral |
| C0495 | config | `app/src/lib/studio/glyphRegistry.ts:48` | var(--edge) |
| C0496 | label | `app/src/lib/studio/glyphRegistry.ts:49` | Elements |
| C0497 | config | `app/src/lib/studio/glyphRegistry.ts:49` | var(--jump) |
| C0498 | label | `app/src/lib/studio/glyphRegistry.ts:50` | Blade |
| C0499 | config | `app/src/lib/studio/glyphRegistry.ts:50` | , label:  |
| C0500 | config | `app/src/lib/studio/glyphRegistry.ts:50` | , cssVar:  |
| C0501 | label | `app/src/lib/studio/glyphRegistry.ts:51` | Notes |
| C0502 | config | `app/src/lib/studio/glyphRegistry.ts:51` | , cssVar:  |
| C0503 | label | `app/src/lib/studio/glyphRegistry.ts:52` | UI accent |
| C0504 | config | `app/src/lib/studio/glyphRegistry.ts:52` | var(--accent) |
| C0505 | label | `app/src/lib/studio/glyphRegistry.ts:53` | UI tint |
| C0506 | config | `app/src/lib/studio/glyphRegistry.ts:53` | , label:  |
| C0507 | config | `app/src/lib/studio/glyphRegistry.ts:53` | , cssVar:  |
| C0508 | label | `app/src/lib/studio/glyphRegistry.ts:57` | Symbol only |
| C0509 | config | `app/src/lib/studio/glyphRegistry.ts:57` | , label:  |
| C0510 | label | `app/src/lib/studio/glyphRegistry.ts:58` | Circle |
| C0511 | label | `app/src/lib/studio/glyphRegistry.ts:59` | Square |
| C0512 | label | `app/src/lib/studio/glyphRegistry.ts:60` | Triangle |
| C0513 | label | `app/src/lib/studio/glyphRegistry.ts:61` | Triangle (down) |
| C0514 | config | `app/src/lib/studio/glyphRegistry.ts:61` | triangle-down |
| C0515 | label | `app/src/lib/studio/glyphRegistry.ts:62` | Diamond |
| C0516 | label | `app/src/lib/studio/glyphRegistry.ts:63` | Star |
| C0517 | config | `app/src/lib/studio/glyphRegistry.ts:63` | , label:  |
| C0518 | label | `app/src/lib/studio/glyphRegistry.ts:64` | Pentagon |
| C0519 | label | `app/src/lib/studio/glyphRegistry.ts:65` | Hexagon |

## compliance (44)

| ID | Kind | Source | Text |
|----|------|--------|------|
| C0016 | label | `app/src/lib/compliance/constraintKinds.ts:13` | No spin features |
| C0017 | hint | `app/src/lib/compliance/constraintKinds.ts:14` | Fail if fly-in, change of foot, or combo spin. |
| C0018 | label | `app/src/lib/compliance/constraintKinds.ts:18` | Forbidden types |
| C0019 | hint | `app/src/lib/compliance/constraintKinds.ts:19` | Ban element types (e.g. choreo sequence). |
| C0020 | label | `app/src/lib/compliance/constraintKinds.ts:23` | Max jump revolution |
| C0021 | hint | `app/src/lib/compliance/constraintKinds.ts:24` | Cap rotation count per jump leg (e.g. no quads). |
| C0022 | label | `app/src/lib/compliance/constraintKinds.ts:29` | Jumps |
| C0023 | config | `app/src/lib/compliance/constraintKinds.ts:29` | , label:  |
| C0024 | label | `app/src/lib/compliance/constraintKinds.ts:30` | Spins |
| C0025 | config | `app/src/lib/compliance/constraintKinds.ts:30` | , label:  |
| C0026 | label | `app/src/lib/compliance/constraintKinds.ts:31` | Step sequences |
| C0027 | config | `app/src/lib/compliance/constraintKinds.ts:31` | step_sequence |
| C0028 | label | `app/src/lib/compliance/constraintKinds.ts:32` | Choreo sequences |
| C0029 | config | `app/src/lib/compliance/constraintKinds.ts:32` | choreo_sequence |
| C0030 | dialog | `app/src/lib/compliance/constraintKinds.ts:38` | No spin features allowed |
| C0031 | dialog | `app/src/lib/compliance/constraintKinds.ts:43` | Choreographic sequence not permitted |
| C0032 | dialog | `app/src/lib/compliance/constraintKinds.ts:46` | No quads — maximum triple rotation per jump leg |
| C0033 | label | `app/src/lib/compliance/profileFixtureRunner.ts:37` | Reference JL SP (legal) |
| C0034 | label | `app/src/lib/compliance/profileFixtureRunner.ts:43` | Broken: single axel |
| C0035 | label | `app/src/lib/compliance/profileFixtureRunner.ts:49` | Broken: choreo seq + missing spin |
| C0036 | label | `app/src/lib/compliance/profileFixtureRunner.ts:55` | Broken: duplicate spin + overlong |
| C0037 | label | `app/src/lib/compliance/profileFixtureRunner.ts:64` | Reference JL SP (legal, ruleset patched) |
| C0038 | label | `app/src/lib/compliance/profileFixtureRunner.ts:76` | Broken: single axel |
| C0039 | label | `app/src/lib/compliance/ruleRegistry.ts:22` | Set exactly |
| C0040 | config | `app/src/lib/compliance/ruleRegistry.ts:22` | , label:  |
| C0041 | label | `app/src/lib/compliance/ruleRegistry.ts:23` | At most |
| C0042 | config | `app/src/lib/compliance/ruleRegistry.ts:23` | , label:  |
| C0043 | label | `app/src/lib/compliance/ruleRegistry.ts:24` | At least |
| C0044 | config | `app/src/lib/compliance/ruleRegistry.ts:24` | , label:  |
| C0045 | label | `app/src/lib/compliance/ruleRegistry.ts:25` | Force |
| C0046 | label | `app/src/lib/compliance/ruleRegistry.ts:26` | Block |
| C0047 | label | `app/src/lib/compliance/ruleRegistry.ts:33` | Program duration |
| C0048 | config | `app/src/lib/compliance/ruleRegistry.ts:38` | Duration limit |
| C0049 | label | `app/src/lib/compliance/ruleRegistry.ts:42` | Spin features |
| C0050 | config | `app/src/lib/compliance/ruleRegistry.ts:47` | No spin features |
| C0051 | label | `app/src/lib/compliance/ruleRegistry.ts:51` | Element types |
| C0052 | config | `app/src/lib/compliance/ruleRegistry.ts:56` | Forbidden element types |
| C0053 | dialog | `app/src/lib/compliance/ruleRegistry.ts:82` | Program duration within limit |
| C0054 | dialog | `app/src/lib/compliance/ruleRegistry.ts:90` | No spin features allowed |
| C0055 | dialog | `app/src/lib/compliance/ruleRegistry.ts:99` | Choreographic sequence not permitted |
| C0056 | label | `app/src/lib/compliance/ruleTemplates.ts:14` | No spin features |
| C0057 | hint | `app/src/lib/compliance/ruleTemplates.ts:15` | Forbid fly-in, change of foot, or combo spin. |
| C0058 | label | `app/src/lib/compliance/ruleTemplates.ts:19` | Forbidden element types |
| C0059 | hint | `app/src/lib/compliance/ruleTemplates.ts:20` | Ban choreo sequence or other types. |

## dialog (2)

| ID | Kind | Source | Text |
|----|------|--------|------|
| C0256 | heading | `app/src/lib/components/studio/ConfirmDialog.svelte:63` | {title} |
| C0257 | button | `app/src/lib/components/studio/ConfirmDialog.svelte:74` | btn-error-outline |

## other (140)

| ID | Kind | Source | Text |
|----|------|--------|------|
| C0254 | button | `app/src/lib/components/studio/CollapsibleSection.svelte:50` | Collapse section |
| C0255 | button | `app/src/lib/components/studio/CollapsibleSection.svelte:50` | Expand section |
| C0258 | attribute | `app/src/lib/components/studio/DockStudioShell.svelte:71` | Context |
| C0259 | attribute | `app/src/lib/components/studio/DockStudioShell.svelte:84` | Design |
| C0260 | attribute | `app/src/lib/components/studio/DockStudioShell.svelte:101` | Protocol |
| C0261 | attribute | `app/src/lib/components/studio/DockStudioShell.svelte:114` | Timeline |
| C0264 | button | `app/src/lib/components/studio/FloatingPane.svelte:191` | M6 2 L3 5 L6 8 |
| C0265 | button | `app/src/lib/components/studio/FloatingPane.svelte:191` | M4 2 L7 5 L4 8 |
| C0266 | button | `app/src/lib/components/studio/FloatingPane.svelte:194` | M4 2 L7 5 L4 8 |
| C0267 | button | `app/src/lib/components/studio/FloatingPane.svelte:194` | M6 2 L3 5 L6 8 |
| C0268 | button | `app/src/lib/components/studio/FloatingPane.svelte:197` | M2 6 L5 3 L8 6 |
| C0269 | button | `app/src/lib/components/studio/FloatingPane.svelte:197` | M2 4 L5 7 L8 4 |
| C0270 | button | `app/src/lib/components/studio/FloatingPane.svelte:199` | M2 4 L5 7 L8 4 |
| C0271 | button | `app/src/lib/components/studio/FloatingPane.svelte:199` | M2 6 L5 3 L8 6 |
| C0304 | label | `app/src/lib/components/studio/SettingsShell.svelte:68` | Settings |
| C0303 | heading | `app/src/lib/components/studio/SettingsShell.svelte:74` | {active.label} |
| C0305 | label | `app/src/lib/components/studio/SettingsShell.svelte:79` | Settings sections |
| C0395 | label | `app/src/lib/components/studio/ThemePresetChips.svelte:47` | Delete {chip.label} |
| C0396 | button | `app/src/lib/components/studio/TimelineTransportBar.svelte:28` | Attached track |
| C0397 | button | `app/src/lib/components/studio/TimelineTransportBar.svelte:28` | No music attached |
| C0398 | attribute | `app/src/lib/components/studio/TimelineTransportBar.svelte:34` | Playhead position |
| C0399 | attribute | `app/src/lib/components/studio/TimelineZoomControls.svelte:81` | Timeline zoom · type any value 0.25–32 · ⌘/Ctrl+scroll · double-click value for 1× |
| C0400 | attribute | `app/src/lib/components/studio/TimelineZoomControls.svelte:86` | Zoom out (playhead anchored) |
| C0401 | label | `app/src/lib/components/studio/TimelineZoomControls.svelte:89` | Zoom out |
| C0402 | label | `app/src/lib/components/studio/TimelineZoomControls.svelte:97` | Timeline zoom level |
| C0403 | attribute | `app/src/lib/components/studio/TimelineZoomControls.svelte:111` | Zoom in (playhead anchored) |
| C0404 | label | `app/src/lib/components/studio/TimelineZoomControls.svelte:114` | Zoom in |
| C0416 | button | `app/src/lib/components/studio/TransportPlayButton.svelte:17` | Pause |
| C0417 | button | `app/src/lib/components/studio/TransportPlayButton.svelte:17` | Play |
| C0418 | button | `app/src/lib/components/studio/TransportPlayButton.svelte:18` | Pause |
| C0419 | button | `app/src/lib/components/studio/TransportPlayButton.svelte:18` | Play |
| C0420 | attribute | `app/src/lib/components/studio/UndoRedoButtons.svelte:28` | Undo (⌘Z) |
| C0421 | label | `app/src/lib/components/studio/UndoRedoButtons.svelte:29` | Undo |
| C0422 | attribute | `app/src/lib/components/studio/UndoRedoButtons.svelte:43` | Redo (⌘⇧Z) |
| C0423 | label | `app/src/lib/components/studio/UndoRedoButtons.svelte:44` | Redo |
| C0433 | label | `app/src/lib/data/expressions.ts:131` | Poses |
| C0434 | config | `app/src/lib/data/expressions.ts:199` | , label:  |
| C0435 | label | `app/src/lib/data/expressions.ts:200` | Audience |
| C0436 | label | `app/src/lib/data/expressions.ts:201` | Inward |
| C0437 | label | `app/src/lib/data/expressions.ts:202` | Upward |
| C0438 | label | `app/src/lib/data/expressions.ts:203` | Downstage |
| C0439 | label | `app/src/lib/data/expressions.ts:204` | Partner |
| C0440 | label | `app/src/lib/data/registry.ts:240` | Jumps |
| C0441 | config | `app/src/lib/data/registry.ts:240` | , label:  |
| C0442 | label | `app/src/lib/data/registry.ts:241` | Spins |
| C0443 | config | `app/src/lib/data/registry.ts:241` | , label:  |
| C0444 | label | `app/src/lib/data/registry.ts:242` | Sequences |
| C0445 | config | `app/src/lib/document/domains/athleteStore.ts:76` | Unnamed athlete |
| C0446 | attribute | `app/src/lib/document/domains/eventStore.ts:307` | Untitled program |
| C0447 | config | `app/src/lib/document/lifecycle.ts:41` | Sample program |
| C0448 | config | `app/src/lib/document/studioSession.ts:85` | New program |
| C0449 | label | `app/src/lib/elementCode.ts:37` | Step seq |
| C0450 | config | `app/src/lib/elementCode.ts:37` | , label:  |
| C0451 | label | `app/src/lib/elementCode.ts:38` | Choreo seq |
| C0452 | config | `app/src/lib/elementCode.ts:38` | , label:  |
| C0453 | label | `app/src/lib/elementCode.ts:39` | Choreo |
| C0454 | config | `app/src/lib/elementCode.ts:39` | , label:  |
| C0455 | config | `app/src/lib/engine/compliance.ts:42` | , message, source:  |
| C0456 | config | `app/src/lib/engine/compliance.ts:43` | , message, source:  |
| C0457 | config | `app/src/lib/engine/customProfile/evaluators/spin.ts:8` | No spin features allowed |
| C0458 | label | `app/src/lib/engine/customProfile/scopes.ts:14` | Program duration |
| C0459 | hint | `app/src/lib/engine/customProfile/scopes.ts:16` | Program music duration with optional grace (± seconds). |
| C0460 | label | `app/src/lib/engine/customProfile/scopes.ts:20` | Axel requirement |
| C0461 | hint | `app/src/lib/engine/customProfile/scopes.ts:22` | Require an exact axel jump code (default 2A). |
| C0462 | label | `app/src/lib/engine/customProfile/scopes.ts:26` | Rotation cap |
| C0463 | hint | `app/src/lib/engine/customProfile/scopes.ts:28` | Maximum rotations per jump leg (solo jumps). |
| C0464 | label | `app/src/lib/engine/customProfile/scopes.ts:32` | Jump code list |
| C0465 | hint | `app/src/lib/engine/customProfile/scopes.ts:34` | Block or allow-only specific jump codes. |
| C0466 | label | `app/src/lib/engine/customProfile/scopes.ts:38` | Spin features |
| C0467 | hint | `app/src/lib/engine/customProfile/scopes.ts:40` | Forbid fly-in, change of foot, or combo spin features. |
| C0468 | label | `app/src/lib/engine/customProfile/scopes.ts:44` | Element types |
| C0469 | hint | `app/src/lib/engine/customProfile/scopes.ts:46` | Forbid element types (e.g. choreo sequence). |
| C0470 | config | `app/src/lib/package/programFactory.ts:42` | Untitled program |
| C0471 | label | `app/src/lib/preferences/registry.ts:10` | Block moves into path glide time |
| C0472 | label | `app/src/lib/preferences/registry.ts:16` | Show coverage heatmap on rink |
| C0473 | label | `app/src/lib/preferences/registry.ts:22` | Snap placement to beat grid |
| C0474 | label | `app/src/lib/preferences/registry.ts:28` | Show beat grid on timeline |
| C0475 | label | `app/src/lib/preferences/registry.ts:34` | Pane layout mode |
| C0476 | label | `app/src/lib/preferences/registry.ts:40` | Float panes manual override |
| C0477 | label | `app/src/lib/preferences/registry.ts:46` | Dock panes manual override |
| C0478 | label | `app/src/lib/preferences/registry.ts:52` | Dock split ratios and minimized panes |
| C0479 | label | `app/src/lib/preferences/registry.ts:58` | Floating pane positions |
| C0480 | label | `app/src/lib/preferences/registry.ts:64` | Theme anchors and material |
| C0481 | label | `app/src/lib/preferences/registry.ts:70` | Athlete planning defaults |
| C0482 | label | `app/src/lib/preferences/registry.ts:76` | Default clip durations for new placements |
| C0483 | label | `app/src/lib/preferences/registry.ts:82` | Per-element default clip durations |
| C0484 | label | `app/src/lib/preferences/registry.ts:88` | Rink marker shapes and colors per element type |
| C0485 | label | `app/src/lib/preferences/registry.ts:94` | Design glide speed on program |
| C0486 | label | `app/src/lib/preferences/registry.ts:100` | Local install id |
| C0487 | label | `app/src/lib/preferences/registry.ts:106` | Consent attestation log |
| C0520 | dialog | `app/src/lib/studio/placementPhysics.ts:191` | Lutz needs a long LBO backward approach — plan corner-to-corner glide |
| C0521 | dialog | `app/src/lib/studio/placementPhysics.ts:197` | Axel is the only forward takeoff (LFO) — plan crossovers and a step forward |
| C0522 | dialog | `app/src/lib/studio/placementPhysics.ts:220` | Prior exits RBO — room for crossovers into a long LBO Lutz approach |
| C0523 | dialog | `app/src/lib/studio/placementPhysics.ts:227` | Takeoff matches prior RBO landing — valid combination entry |
| C0524 | config | `app/src/lib/studio/rosterGrid.ts:9` | , label:  |
| C0525 | config | `app/src/lib/studio/rosterGrid.ts:10` | , label:  |
| C0526 | label | `app/src/lib/studio/rosterGrid.ts:11` | Lo |
| C0527 | config | `app/src/lib/studio/rosterGrid.ts:11` | , label:  |
| C0528 | config | `app/src/lib/studio/rosterGrid.ts:12` | , label:  |
| C0529 | label | `app/src/lib/studio/rosterGrid.ts:13` | Lz |
| C0530 | config | `app/src/lib/studio/rosterGrid.ts:13` | , label:  |
| C0531 | config | `app/src/lib/studio/rosterGrid.ts:14` | , label:  |
| C0548 | config | `app/src/lib/studio/userThemes.ts:98` | Imported |
| C0549 | hint | `app/src/lib/theme/buildTheme.ts:463` | Studio render theme — generated from anchors.default.json |
| C0550 | config | `app/src/lib/theme/gradientStrategies.ts:27` | , radialY:  |
| C0551 | config | `app/src/lib/theme/gradientStrategies.ts:167` | paneBody |
| C0552 | config | `app/src/lib/theme/materialPipeline.ts:257` | metalSweep |
| C0553 | config | `app/src/lib/theme/materialPipeline.ts:257` | paneBody |
| C0554 | config | `app/src/lib/theme/materialPipeline.ts:258` | liquidGlass |
| C0555 | config | `app/src/lib/theme/materialPipeline.ts:258` | paneBody |
| C0556 | label | `app/src/lib/theme/materialPresets.ts:15` | Frosted glass |
| C0557 | hint | `app/src/lib/theme/materialPresets.ts:16` | Shipped Ice glass — parity baseline. |
| C0558 | label | `app/src/lib/theme/materialPresets.ts:21` | Liquid metal |
| C0559 | hint | `app/src/lib/theme/materialPresets.ts:22` | Compressed chroma sweep, specular rim, grain (dev). |
| C0560 | label | `app/src/lib/theme/materialPresets.ts:42` | Iridescent |
| C0561 | hint | `app/src/lib/theme/materialPresets.ts:43` | Sheen on glass + accents — pair with a chroma theme (Ice, Frost, …). |
| C0562 | label | `app/src/lib/theme/materialPresets.ts:62` | Grey frost |
| C0563 | hint | `app/src/lib/theme/materialPresets.ts:63` | Neutral grey frost — 4px blur, no pane fill (dev). |
| C0564 | config | `app/src/lib/theme/materialTiers.ts:21` | material-shell-pane-body |
| C0565 | label | `app/src/lib/theme/paletteProposalTemplates.ts:33` | Glacier |
| C0566 | hint | `app/src/lib/theme/paletteProposalTemplates.ts:35` | Cool blue-white; custom teal-blue chrome separates from greener elements. |
| C0567 | label | `app/src/lib/theme/paletteProposalTemplates.ts:51` | Aurora |
| C0568 | hint | `app/src/lib/theme/paletteProposalTemplates.ts:53` | Sea-green path/elements; aquatic teal chrome. |
| C0569 | label | `app/src/lib/theme/paletteProposalTemplates.ts:69` | Dusk Ice |
| C0570 | hint | `app/src/lib/theme/paletteProposalTemplates.ts:71` | Evening-cool surface; periwinkle chrome vs bluer elements. |
| C0571 | label | `app/src/lib/theme/paletteProposalTemplates.ts:87` | Sencha |
| C0572 | hint | `app/src/lib/theme/paletteProposalTemplates.ts:89` | Warm paper; olive elements and forest chrome; teal path counterpoint. |
| C0573 | label | `app/src/lib/theme/paletteProposalTemplates.ts:105` | Wine |
| C0574 | hint | `app/src/lib/theme/paletteProposalTemplates.ts:107` | Plum elements and wine chrome; teal path keeps cool counterpoint. |
| C0575 | label | `app/src/lib/theme/paletteProposalTemplates.ts:123` | Nocturne |
| C0576 | hint | `app/src/lib/theme/paletteProposalTemplates.ts:125` | Indigo elements and chrome; blue-hour cool paper. |
| C0577 | label | `app/src/lib/theme/themePresets.ts:196` | Ice |
| C0578 | label | `app/src/lib/theme/themePresets.ts:207` | Frost |
| C0579 | label | `app/src/lib/theme/themePresets.ts:236` | Lavender |
| C0580 | label | `app/src/lib/theme/themePresets.ts:255` | Slate |
| C0581 | label | `app/src/lib/theme/themePresets.ts:287` | Tangerine |
| C0582 | hint | `app/src/lib/theme/themePresets.ts:291` | Warm orange UI chrome; cool teal elements and blade — contrast palette. |
| C0583 | label | `app/src/lib/theme/themePresets.ts:337` | Catppuccin |
| C0584 | hint | `app/src/lib/theme/themePresets.ts:341` | Catppuccin Latte / Mocha — Blue elements, Mauve chrome, Teal path. |
| C0585 | config | `app/src/lib/types-athlete.ts:186` | Unnamed athlete |
