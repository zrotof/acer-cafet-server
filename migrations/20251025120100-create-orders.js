'use strict';


module.exports = {
    async up(queryInterface, Sequelize) {
        await queryInterface.createTable('orders', {
            id: { type: Sequelize.INTEGER, allowNull: false, autoIncrement: true, primaryKey: true },

            customerName: { type: Sequelize.STRING, allowNull: true },
            paymentMethod: {
                type: Sequelize.ENUM('Espèces', 'Paypal', 'WERO', 'Crédit'),
                allowNull: false
            },
            paidAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },

            createdAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') },
            updatedAt: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.fn('NOW') }
        });

        //await queryInterface.addIndex('orders', ['paymentMethod']);
        //await queryInterface.addIndex('orders', ['createdAt']);
    },

    async down(queryInterface) {
        // 1) Drop table
        await queryInterface.dropTable('orders');

        // 2) Drop implicit enum type created by Sequelize for Postgres
        //    Name convention: enum_<table>_<column>
        await queryInterface.sequelize.query('DROP TYPE IF EXISTS "enum_orders_paymentMethod";');
    }
};
