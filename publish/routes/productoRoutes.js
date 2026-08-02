const express = require('express');
const router = express.Router();
const productoController = require('../controllers/productoController');
const { requireRole } = require('../middleware/auth');

router.get('/', productoController.getAll);
router.get('/:id', productoController.getById);
router.post('/', requireRole('ADMIN', 'ALMACENERO'), productoController.create);
router.put('/:id', requireRole('ADMIN', 'ALMACENERO'), productoController.update);
router.delete('/:id', requireRole('ADMIN'), productoController.delete);

module.exports = router;
