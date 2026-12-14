import { Router } from 'express';
import Issue from '../models/Issue.js';
import { priorities, statuses, validateIssue } from '../validation/issue.js';

export function createIssueRouter(Model = Issue) {
  const router = Router();
  router.get('/', async (req, res, next) => {
    try {
      const { status, priority, q } = req.query;
      if (status && !statuses.includes(status)) return res.status(400).json({ error: 'Invalid status filter.' });
      if (priority && !priorities.includes(priority)) return res.status(400).json({ error: 'Invalid priority filter.' });
      const filter = {};
      if (status) filter.status = status;
      if (priority) filter.priority = priority;
      if (q?.trim()) {
        const safeQuery = q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        filter.$or = [{ title: { $regex: safeQuery, $options: 'i' } }, { description: { $regex: safeQuery, $options: 'i' } }, { labels: { $regex: safeQuery, $options: 'i' } }];
      }
      const issues = await Model.find(filter).sort({ updatedAt: -1 }).limit(100).lean();
      return res.json({ issues, count: issues.length });
    } catch (error) { return next(error); }
  });
  router.get('/:id', async (req, res, next) => {
    try {
      if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(400).json({ error: 'Invalid issue ID.' });
      const issue = await Model.findById(req.params.id).lean();
      return issue ? res.json({ issue }) : res.status(404).json({ error: 'Issue not found.' });
    } catch (error) { return next(error); }
  });
  router.post('/', async (req, res, next) => {
    const { errors, value } = validateIssue(req.body);
    if (Object.keys(errors).length) return res.status(422).json({ error: 'Please fix the highlighted fields.', details: errors });
    try { const issue = await Model.create(value); return res.status(201).json({ issue }); }
    catch (error) { return next(error); }
  });
  router.patch('/:id', async (req, res, next) => {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(400).json({ error: 'Invalid issue ID.' });
    const { errors, value } = validateIssue(req.body, { partial: true });
    if (Object.keys(errors).length) return res.status(422).json({ error: 'Please fix the highlighted fields.', details: errors });
    if (!Object.keys(value).length) return res.status(400).json({ error: 'Provide at least one field to update.' });
    try {
      const issue = await Model.findByIdAndUpdate(req.params.id, value, { returnDocument: 'after', runValidators: true }).lean();
      return issue ? res.json({ issue }) : res.status(404).json({ error: 'Issue not found.' });
    } catch (error) { return next(error); }
  });
  router.delete('/:id', async (req, res, next) => {
    if (!/^[a-f\d]{24}$/i.test(req.params.id)) return res.status(400).json({ error: 'Invalid issue ID.' });
    try {
      const issue = await Model.findByIdAndDelete(req.params.id);
      return issue ? res.status(204).end() : res.status(404).json({ error: 'Issue not found.' });
    } catch (error) { return next(error); }
  });
  return router;
}
