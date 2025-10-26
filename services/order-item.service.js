const { OrderItem, Product } = require('../../sequelize/models');

module.exports = {
  create: async (data) => {
    // si unit_price_eur n’est pas fourni, on récupère celui du produit
    if (data.unit_price_eur == null) {
      const p = await Product.findByPk(data.product_id);
      if (!p || !p.active) throw new Error('Produit indisponible');
      data.unit_price_eur = p.price_eur;
    } else {
      data.unit_price_eur = String(data.unit_price_eur).replace(',', '.');
    }
    return OrderItem.create({
      order_id: data.order_id,
      product_id: data.product_id,
      quantity: data.quantity || 1,
      unit_price_eur: Number(data.unit_price_eur).toFixed(2)
    });
  },

  findAll: (where = {}) => OrderItem.findAll({ where, order: [['created_at','DESC']] }),
  findById: (id) => OrderItem.findByPk(id),

  updateById: async (id, data) => {
    const item = await OrderItem.findByPk(id);
    if (!item) return null;
    if (data.unit_price_eur != null) {
      data.unit_price_eur = Number(String(data.unit_price_eur).replace(',', '.')).toFixed(2);
    }
    await item.update(data);
    return item;
  },

  deleteById: async (id) => {
    const item = await OrderItem.findByPk(id);
    if (!item) return 0;
    await item.destroy();
    return 1;
  }
};
