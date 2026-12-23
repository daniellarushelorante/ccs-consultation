// Why a student wants a consultation. Shown as quick-pick chips and used for admin insights.
const PURPOSES = ['Capstone / Thesis', 'Grades', 'Academic advising', 'Project help', 'Other'];

// Live office status a professor can set for the day.
const STATUSES = {
  in: { label: 'In office', cls: 'in' },
  class: { label: 'In class', cls: 'class' },
  busy: { label: 'In a meeting', cls: 'busy' },
  away: { label: 'Away', cls: 'away' },
};

module.exports = { PURPOSES, STATUSES };
