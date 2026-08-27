import { PosPayment } from "@point_of_sale/app/models/pos_payment";
import { patch } from "@web/core/utils/patch";

/**
 * Los datos del cupón viven en la línea de pago del POS.
 *
 * Se declaran acá y en `_load_pos_data_fields` del lado servidor: si faltan en
 * cualquiera de los dos lados, el cajero los tipea, la pantalla los muestra, y
 * se pierden al sincronizar sin ningún error visible.
 */
patch(PosPayment.prototype, {
    setup(vals) {
        super.setup(...arguments);
        this.card_voucher_number = vals.card_voucher_number || "";
        this.card_batch_number = vals.card_batch_number || "";
        this.card_terminal = vals.card_terminal || "";
        this.card_authorization_code = vals.card_authorization_code || "";
        this.card_installments = vals.card_installments || 0;
        // card_brand y card_no son NATIVOS de pos.payment: no se redefinen,
        // se reusan tal como vienen.
    },

    /** ¿este cobro necesita cupón? */
    get isCardPayment() {
        return Boolean(this.payment_method_id?.is_card);
    },

    /** Falta el cupón y hay importe: no se puede cerrar la venta. */
    get missingVoucher() {
        return (
            this.isCardPayment &&
            Boolean(this.getAmount()) &&
            !String(this.card_voucher_number || "").trim()
        );
    },

    export_for_printing() {
        const res = super.export_for_printing(...arguments);
        // El cupón en el ticket del cliente: es el número que le permite
        // reclamar al adquirente si algo sale mal.
        if (this.isCardPayment && this.card_voucher_number) {
            res.card_voucher_number = this.card_voucher_number;
        }
        return res;
    },
});
