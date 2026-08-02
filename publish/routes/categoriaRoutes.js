const express = require('express');
const router = express.Router();
const categoriaController = require('../controllers/categoriaController');
const { requireRole } = require('../middleware/auth');

router.get('/', categoriaController.getAll);
router.post('/', requireRole('ADMIN'), categoriaController.create);
router.put('/:id', requireRole('ADMIN'), categoriaController.update);
router.delete('/:id', requireRole('ADMIN'), categoriaController.delete);

module.exports = router;
