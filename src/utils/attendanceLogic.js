export function calcPercentage(subject) {
  const delivered = Number(subject.delivered) || 0;
  const attended = Number(subject.attended || 0) + Number(subject.dl_used || 0);
  if (delivered === 0) return 0;
  return (attended / delivered) * 100;
}

export function autoApplyML(subject) {
  const delivered = Number(subject.delivered || 0);
  const attended = Number(subject.attended || 0) + Number(subject.dl_used || 0);
  let ml_remaining = Number(subject.ml_approved || 0) - Number(subject.ml_used || 0);
  if (delivered === 0) return;
  const currPerc = attended / delivered;
  if (currPerc >= 0.75 || ml_remaining <= 0) return;

  const targetAttended = Math.ceil(0.75 * delivered);
  const required = Math.max(0, targetAttended - attended);
  const mlToUse = Math.min(required, ml_remaining);

  subject.attended = Number(subject.attended || 0) + mlToUse;
  subject.ml_used = Number(subject.ml_used || 0) + mlToUse;
}

export function canTakeHoliday(subject, missedClasses) {
  const delivered = Number(subject.delivered || 0);
  const attended = Number(subject.attended || 0) + Number(subject.dl_used || 0);
  let ml_remaining = Number(subject.ml_approved || 0) - Number(subject.ml_used || 0);

  const futureDelivered = delivered + missedClasses;
  const futureAttended = attended;

  if (futureDelivered === 0) return { possible: true, extraAttendNeeded: 0, mlNeeded: 0 };

  const requiredTotalAttended = Math.ceil(0.75 * futureDelivered);
  let shortBy = Math.max(0, requiredTotalAttended - futureAttended);

  if (shortBy <= ml_remaining) {
    return { possible: true, extraAttendNeeded: 0, mlNeeded: shortBy };
  }

  const extraAttendNeeded = shortBy - ml_remaining;
  return { possible: false, extraAttendNeeded, mlNeeded: ml_remaining };
}

export function applyDL(subject, n = 1) {
  subject.dl_used = Number(subject.dl_used || 0) + n;
  subject.attended = Number(subject.attended || 0) + n;
  subject.delivered = Number(subject.delivered || 0) + n;
}

export function applyAbsent(subject, n = 1) {
  subject.absent = Number(subject.absent || 0) + n;
  subject.delivered = Number(subject.delivered || 0) + n;
}

export function applyAttend(subject, n = 1) {
  subject.attended = Number(subject.attended || 0) + n;
  subject.delivered = Number(subject.delivered || 0) + n;
}
