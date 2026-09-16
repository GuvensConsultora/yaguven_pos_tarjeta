from odoo import api, fields, models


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
    card_data_mode = fields.Selection(
        [('voucher', 'Cupón de tarjeta'),
         ('operation', 'Número de operación')],
        string='Datos a pedir', default='voucher', required=True,
        help='Qué pide el POS al cobrar con este medio.\n\n'
             '· Cupón de tarjeta: cupón (obligatorio), lote, terminal, '
             'autorización, cuotas y últimos 4, tal como vienen en el ticket '
             'de la terminal.\n'
             '· Número de operación: sólo ese dato, obligatorio. Para billeteras '
             'como MercadoPago, cuyo detalle del pago no trae lote, terminal ni '
             'cuotas.\n\n'
             'Se define acá y no por el nombre del medio: una billetera nueva '
             'funciona sin tocar código.',
    )

    @api.model
    def _load_pos_data_fields(self, config):
        """`is_card` tiene que viajar al navegador.

        El JS decide si pedir el cupón con `payment_method_id.is_card`. El core
        SI define este método para `pos.payment.method` (devuelve 11 campos), asi
        que acá la lista es restrictiva de entrada y hay que sumar: sin esto el
        campo llega `undefined`, `isCardPayment` da siempre falso y la pantalla
        de cupón no aparece nunca, sin ningún error a la vista.

        Es el caso inverso al de `pos.payment` (ver el comentario largo en
        pos_payment.py): ahí el super devuelve `[]` y sumar rompe.
        """
        return super()._load_pos_data_fields(config) + ['is_card', 'card_data_mode']
