const svc = require('../services/order.service');

exports.create = async (req, res) => {
  try { res.status(201).json(await svc.create(req.body)); }
  catch (e) { res.status(400).json({ error: e.message }); }
};

exports.list = async (req, res, next) => {

  try {
    const { date } = req.query;

    const orders = await svc.findAllWithTotal(date);

    res.json(orders);
  } catch (err) {
    next(err);
  }
};

exports.get = async (req, res) => {
  const item = await svc.findByIdWithItemsAndTotal(req.params.id);
  if (!item) return res.status(404).json({ error: 'Not found' });
  res.json(item);
};

exports.update = async (req, res) => {
  try {
    const id = Number(req.params.id);
    const item = await svc.updateOrderById(id, req.body);
    if (!item) return res.status(404).json({ error: 'Not found' });
    res.json(item);
  } catch (e) { res.status(400).json({ error: e.message }); }
};

exports.remove = async (req, res) => {
  try {
    const id = Number(req.params.id);
    await svc.deleteOrderById(id);

    res.json({ deleted: true, id });
  } catch (e) {
      next(e)
  }
};
