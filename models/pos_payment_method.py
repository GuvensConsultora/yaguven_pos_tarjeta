from odoo import fields, models


class PosPaymentMethod(models.Model):
    _inherit = 'pos.payment.method'

    is_card = fields.Boolean(
        string='Es tarjeta',
        help='Marcar en los medios de pago con tarjeta de crédito o débito.\n\n'
             'Al cobrar con este medio, el POS pide el número de cupón y permite '
             'cargar lote, terminal, autorización y cuotas. Esos datos son los que '
             'después permiten cruzar el cobro contra la liquidación del adquirente.\n\n'
             'Se define acá y no se deduce del nombre del medio de pago: un medio '
             'nuevo funciona sin tocar código.',
    )
