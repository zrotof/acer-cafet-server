const { models } = require('../models');

module.exports = {
  findAll: (where = {}) => {
    return models.Product.findAll({ where })
  },

/*
  create: (data) => Product.create(data),
  findById: (id) => Product.findByPk(id),
  updateById: async (id, data) => {
    const item = await Product.findByPk(id);
    if (!item) return null;
    await item.update(data);
    return item;
  },
  deleteById: async (id) => {
    const item = await Product.findByPk(id);
    if (!item) return 0;
    await item.destroy();
    return 1;
  }
*/
};
