const { models, sequelize } = require('../models');
const { Op } = require('sequelize');

module.exports = {
  create: async ({ customerName, paymentMethod, items = [] }) => {
    return sequelize.transaction(async (t) => {
      const order = await models.Order.create({ customerName, paymentMethod }, { transaction: t });

      for (const it of items) {
        const product = await models.Product.findByPk(it.productId, { transaction: t });
        if (!product || !product.active) throw new Error('Produit indisponible');

        const price = (it.price != null)
          ? String(it.price).replace(',', '.')
          : product.price;

        await models.OrderItem.create({
          orderId: order.id,
          productId: product.id,
          quantity: it.quantity || 1,
          price: Number(price).toFixed(2)
        }, { transaction: t });
      }

      return order;
    });
  },

  findAllWithTotal: async (date) => {

    const where = {};

    if (date) {
      // On traite "YYYY-MM-DD" en UTC -> journée complète [00:00:00, 24:00:00)
      const start = new Date(`${date}T00:00:00.000Z`);
      const end = new Date(`${date}T00:00:00.000Z`);
      end.setUTCDate(end.getUTCDate() + 1);

      where.paidAt = { [Op.gte]: start, [Op.lt]: end };
    }

    const orders = await models.Order.findAll({
      where,
      attributes: ['id', 'paidAt', 'customerName', 'paymentMethod'],
      include: [
        {
          model: models.OrderItem,
          as: 'items',
          attributes: ['quantity', 'price'],
          include: [{ model: models.Product, as: 'product', attributes: ['name'] }],
        },
      ],
      order: [['paidAt', 'DESC'], ['id', 'DESC']],
    });

    return plain = orders.map(o => {
      const j = o.toJSON();
      j.items = j.items.map(it => ({ ...it, name: it.product?.name }));
      j.items.forEach(it => delete it.product);
      return j;
    });
  },

  updateOrderById: async (id, { customerName, paymentMethod, items }) => {
    return sequelize.transaction(async (t) => {
      const order = await models.Order.findByPk(id, { transaction: t });
      if (!order) return { updated: false, reason: 'NOT_FOUND' };

      // 1) Mise à jour de l'en-tête (si fourni)
      const patch = {};
      if (customerName !== undefined) patch.customerName = customerName;
      if (paymentMethod !== undefined) patch.paymentMethod = paymentMethod;

      if (Object.keys(patch).length > 0) {
        await order.update(patch, { transaction: t });
      }

      // 2) Remplacement des items uniquement si "items" est fourni
      if (Array.isArray(items)) {
        // Supprime tout puis recrée (simple et robuste)
        await models.OrderItem.destroy({ where: { orderId: order.id }, transaction: t });

        for (const it of items) {
          if (!it?.productId) throw new Error('Item invalide: productId manquant');

          const product = await models.Product.findByPk(it.productId, { transaction: t });
          if (!product || !product.active) throw new Error('Produit indisponible');

          const quantity = Number(it.quantity ?? 1);
          if (!Number.isFinite(quantity) || quantity < 1) throw new Error('Quantité invalide');

          await models.OrderItem.create({
            orderId: order.id,
            productId: product.id,
            quantity,
            price: it.price,
          }, { transaction: t });
        }
      }

      // 3) Relit la commande MAJ + aplatit comme findAllWithTotal
      const updated = await models.Order.findByPk(order.id, {
        transaction: t,
        attributes: ['id', 'paidAt', 'customerName', 'paymentMethod'],
        include: [
          {
            model: models.OrderItem,
            as: 'items',
            attributes: ['quantity', 'price'],
            include: [{ model: models.Product, as: 'product', attributes: ['name'] }],
          },
        ],
        order: [[{ model: models.OrderItem, as: 'items' }, 'id', 'ASC']],
      });

      const j = updated.toJSON();
      j.items = j.items.map(it => ({ ...it, name: it.product?.name }));
      j.items.forEach(it => delete it.product);

      return { updated: true, order: j };
    });
  },

  deleteOrderById: async (id) => {
    return sequelize.transaction(async (t) => {
      const order = await models.Order.findByPk(id, { transaction: t });
      if (!order) return { deleted: false, reason: 'NOT_FOUND' };

      await order.destroy({ transaction: t });
      return { deleted: true, id };
    });
  },

};
