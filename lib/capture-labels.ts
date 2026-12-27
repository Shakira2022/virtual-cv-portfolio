// Brief scope labels for results that should not be mistaken for a live
// measurement, generated answer, or established communication session.
// Full capture provenance is kept in docs/capture-provenance.json.
export function captureLabel(src: string): string | null {
  if (/rvas-(soc-(overview|alerts)|detection-rules|graph-dependencies|ai-)/.test(src)) return "Recorded local run"
  if (/live-call-(connected|incoming)|live-dispatcher-call-track/.test(src)) return "Simulated call state"
  if (/live-call-outgoing/.test(src)) return "Call setup preview"
  if (/live-assistant-(answer|isizulu|afrikaans)/.test(src)) return "Illustrative assistant response"
  if (/live-(voice-(navigation|tracking)|blind-voice-settings)/.test(src)) return "Simulated speech input"
  if (/plant-training-(progress|data-selection)/.test(src)) return "Illustrative training screen"
  if (/plant-(disease-prediction|feedback)/.test(src)) return "Illustrative prediction workflow"
  if (/plant-training-(saved-run|learning-metrics)/.test(src)) return "Saved training results"
  if (/phishing-(training-metrics|confusion-matrix|roc-pr)/.test(src)) return "Recorded model evaluation"
  return null
}
