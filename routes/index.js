const router = require('express').Router();

router.use('/products', require('./products.routes'));
router.use('/orders', require('./orders.routes'));
// router.use('/order-items', require('./order-items.routes'));

module.exports = router;
