export const priorities = ['Low', 'Medium', 'High', 'Critical'];
export const statuses = ['Open', 'In Progress', 'Resolved'];

export function validateIssue(input, { partial = false } = {}) {
  const errors = {};
  const result = {};
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { errors: { body: 'Request body must be a JSON object.' }, value: result };
  }
  const has = (key) => Object.hasOwn(input, key);
  if (!partial || has('title')) {
    if (typeof input.title !== 'string' || input.title.trim().length < 3 || input.title.trim().length > 120) errors.title = 'Title must be between 3 and 120 characters.';
    else result.title = input.title.trim();
  }
  if (!partial || has('description')) {
    if (input.description === undefined && !partial) result.description = '';
    else if (typeof input.description !== 'string' || input.description.trim().length > 2000) errors.description = 'Description must be text with at most 2000 characters.';
    else result.description = input.description.trim();
  }
  if (has('priority')) {
    if (!priorities.includes(input.priority)) errors.priority = `Priority must be one of: ${priorities.join(', ')}.`;
    else result.priority = input.priority;
  } else if (!partial) result.priority = 'Medium';
  if (has('status')) {
    if (!statuses.includes(input.status)) errors.status = `Status must be one of: ${statuses.join(', ')}.`;
    else result.status = input.status;
  } else if (!partial) result.status = 'Open';
  if (has('labels')) {
    if (!Array.isArray(input.labels) || input.labels.length > 8 || input.labels.some((label) => typeof label !== 'string' || label.trim().length === 0 || label.trim().length > 24)) errors.labels = 'Labels must be up to 8 non-empty strings of 24 characters or fewer.';
    else result.labels = [...new Set(input.labels.map((label) => label.trim()))];
  } else if (!partial) result.labels = [];
  if (has('dueDate')) {
    if (input.dueDate === '' || input.dueDate === null) result.dueDate = null;
    else if (typeof input.dueDate !== 'string' || Number.isNaN(Date.parse(input.dueDate))) errors.dueDate = 'Due date must be a valid date.';
    else result.dueDate = new Date(input.dueDate);
  } else if (!partial) result.dueDate = null;
  return { errors, value: result };
}
