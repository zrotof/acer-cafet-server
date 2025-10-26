'use strict';

const { Model } = require('sequelize');
const PaymentWayMethodEnum = require('../enums/payment-method.enum');

module.exports = (sequelize, DataTypes) => {
  class Order extends Model {
    static associate(models) {
      // Une commande possède plusieurs lignes
      Order.hasMany(models.OrderItem, {
        foreignKey: 'orderId',
        as: 'items',
        onDelete: 'CASCADE',
      });
    }
  }

  Order.init(
    {
      customerName: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      paymentMethod: {
        type: DataTypes.ENUM(
          PaymentWayMethodEnum.CASH,
          PaymentWayMethodEnum.PAYPAL,
          PaymentWayMethodEnum.WERO,
          PaymentWayMethodEnum.CREDIT
        ),
        allowNull: false,
      },
      paidAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      }
    },
    {
      sequelize,
      modelName: 'Order',
      tableName: 'orders',
      timestamps: true,
    }
  );

  return Order;
};
