const svc = require('../services/order-items.service');

exports.create = async (req, res) => {
  try { res.status(201).json(await svc.create(req.body)); }
  catch (e) { res.status(400).json({ error: e.message }); }
};

exports.list = async (req, res) => {
  const where = {};
  if (req.query.order_id) where.order_id = req.query.order_id;
  if (req.query.product_id) where.product_id = req.query.product_id;
  res.json(await svc.findAll(where));
};

exports.get = async (req, res) => {
  const item = await svc.findById(req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  res.json(item);
};

exports.update = async (req, res) => {
  try {
    const item = await svc.updateById(req.params.id, req.body);
    if (!item) return res.status(404).json({ error: 'Not found' });
    res.json(item);
  } catch (e) { res.status(400).json({ error: e.message }); }
};

exports.remove = async (req, res) => {
  const n = await svc.deleteById(req.params.id);
  if (!n) return res.status(404).json({ error: 'Not found' });
  res.status(204).send();
};
