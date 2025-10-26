'use strict';

module.exports = {
  async up(queryInterface, Sequelize) {
    const now = new Date();

    // N.B. : DECIMAL → passe des chaînes avec un point (ex: "2.50")
    await queryInterface.bulkInsert('products', [
      { name: 'Café filtre',      price: '1.50', active: true,  createdAt: now, updatedAt: now },
      { name: 'Cappuccino',       price: '2.80', active: true,  createdAt: now, updatedAt: now },
      { name: 'Thé menthe',       price: '2.00', active: true,  createdAt: now, updatedAt: now },
      { name: 'Bissap (25cl)',    price: '2.00', active: true,  createdAt: now, updatedAt: now },
      { name: 'Gingembre (25cl)', price: '2.50', active: true,  createdAt: now, updatedAt: now },
      { name: 'Eau 50cl',         price: '1.00', active: true,  createdAt: now, updatedAt: now },
      { name: 'Soda 33cl',        price: '2.50', active: true,  createdAt: now, updatedAt: now },
      { name: 'Sandwich jambon',  price: '4.50', active: true,  createdAt: now, updatedAt: now },
      { name: 'Croque-monsieur',  price: '3.50', active: true,  createdAt: now, updatedAt: now },
      { name: 'Tacos boeuf',      price: '5.50', active: true,  createdAt: now, updatedAt: now },
      { name: 'Bagel poulet',     price: '5.00', active: true,  createdAt: now, updatedAt: now },
      { name: 'Pâtes carbo',      price: '6.50', active: true,  createdAt: now, updatedAt: now },
      { name: 'Frites',           price: '2.50', active: true,  createdAt: now, updatedAt: now },
      { name: 'Gâteau chocolat',  price: '3.00', active: true,  createdAt: now, updatedAt: now },
      { name: 'Muffin',           price: '2.20', active: true,  createdAt: now, updatedAt: now }
    ], {});
  },

  async down(queryInterface, Sequelize) {
    // Supprime uniquement les produits insérés par ce seed (via leurs noms)
    await queryInterface.bulkDelete('products', {
      name: [
        'Café filtre', 'Cappuccino', 'Thé menthe', 'Bissap (25cl)', 'Gingembre (25cl)',
        'Eau 50cl', 'Soda 33cl', 'Sandwich jambon', 'Croque-monsieur', 'Tacos boeuf',
        'Bagel poulet', 'Pâtes carbo', 'Frites', 'Gâteau chocolat', 'Muffin'
      ]
    }, {});
  }
};
