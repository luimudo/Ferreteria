const express = require('express');
const router = express.Router();
const correlativoController = require('../controllers/correlativoController');
const { requireRole } = require('../middleware/auth');

router.get('/', correlativoController.getAll);
router.put('/:id', requireRole('ADMIN'), correlativoController.update);

module.exports = router;
