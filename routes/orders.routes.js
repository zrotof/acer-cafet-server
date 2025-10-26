const router = require('express').Router();
const ctrl = require('../controllers/order.controller');

router.delete('/:id', ctrl.remove);
router.get('/:id', ctrl.get);
router.put('/:id', ctrl.update);
router.post('/', ctrl.create);
router.get('/', ctrl.list);

module.exports = router;
