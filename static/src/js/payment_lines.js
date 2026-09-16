import { PaymentScreenPaymentLines } from "@point_of_sale/app/screens/payment_screen/payment_lines/payment_lines";
import { patch } from "@web/core/utils/patch";
import { onMounted, onPatched } from "@odoo/owl";

/** El cupón es el único obligatorio: es el que cruza contra la liquidación. */
const CAMPOS_TARJETA = [
    { k: "card_voucher_number", et: "Cupón *", tipo: "text", req: true, ph: "del ticket" },
    { k: "card_batch_number", et: "Lote", tipo: "text" },
    { k: "card_terminal", et: "Terminal", tipo: "text" },
    { k: "card_authorization_code", et: "Autorización", tipo: "text" },
    { k: "card_installments", et: "Cuotas", tipo: "number" },
    { k: "card_no", et: "Últimos 4", tipo: "text", max: 4 },
];

/**
 * Billeteras (MercadoPago): el detalle del pago sólo trae el número de
 * operación. Se guarda en el mismo campo que el cupón, que cumple el mismo
 * papel, así la validación y el ticket no necesitan un caso aparte.
 */
const CAMPOS_OPERACION = [
    { k: "card_voucher_number", et: "N° de operación *", tipo: "text", req: true, ph: "del detalle del pago" },
];

/** Qué campos pedir según «Datos a pedir» del medio de pago. */
function camposDe(line) {
    return line.payment_method_id?.card_data_mode === "operation"
        ? CAMPOS_OPERACION
        : CAMPOS_TARJETA;
}

/**
 * Dibuja los datos del cupón en el DOM, en vez de declararlos en el template.
 *
 * POR QUE ASI: cualquier `t-if` o `t-foreach` dentro de un xpath heredado sobre
 * `PaymentScreenPaymentLines` hace que OWL descarte el template ENTERO, sin
 * error visible. Es lo que tuvo estos campos invisibles desde el 27/08: el
 * servidor exigía el cupón y la pantalla no lo pedía, así que una venta con
 * tarjeta no se podía cerrar. El template aporta sólo `.yg-card-host` y el
 * contenido se arma acá.
 */
patch(PaymentScreenPaymentLines.prototype, {
    setup() {
        super.setup(...arguments);
        onMounted(() => this._ygPintarCupon());
        onPatched(() => this._ygPintarCupon());
    },

    get ygLineaTarjeta() {
        const ls = this.props.paymentLines || [];
        return ls.find((l) => l.isSelected?.() && l.isCardPayment) ||
               ls.find((l) => l.isCardPayment);
    },

    _ygPintarCupon() {
        const host = document.querySelector(".yg-card-host");
        if (!host) {
            return;
        }
        const line = this.ygLineaTarjeta;
        if (!line) {
            host.innerHTML = "";
            host.dataset.ygUuid = "";
            return;
        }
        const campos = camposDe(line);
        // Redibujar en cada tecla haría perder el foco del input.
        if (host.dataset.ygUuid === line.uuid) {
            this._ygMarcarFaltantes(host, line);
            return;
        }
        host.dataset.ygUuid = line.uuid;
        host.innerHTML = "";

        const caja = document.createElement("div");
        caja.className = "yg-card-data d-flex flex-wrap gap-2 p-2 mt-2 border rounded-3";
        caja.style.flexBasis = "100%";
        const tit = document.createElement("div");
        tit.className = "w-100 fw-bold small text-muted";
        tit.textContent = campos === CAMPOS_OPERACION
            ? `Datos de la operación — ${line.payment_method_id.name}`
            : `Datos del cupón — ${line.payment_method_id.name}`;
        caja.appendChild(tit);

        for (const c of campos) {
            const col = document.createElement("div");
            col.className = "d-flex flex-column";
            const lab = document.createElement("label");
            lab.className = "o_form_label small text-muted";
            lab.textContent = c.et;
            col.appendChild(lab);

            const inp = document.createElement("input");
            inp.type = c.tipo;
            inp.className = "form-control form-control-sm";
            if (c.ph) {
                inp.placeholder = c.ph;
            }
            if (c.max) {
                inp.maxLength = c.max;
            }
            inp.value = line[c.k] || "";
            inp.onchange = (ev) => {
                const v = ev.target.value;
                line[c.k] = c.tipo === "number" ? parseInt(v || 0, 10) : v.trim();
                this._ygMarcarFaltantes(host, line);
            };
            inp.dataset.ygCampo = c.k;
            col.appendChild(inp);
            caja.appendChild(col);
        }
        host.appendChild(caja);
        this._ygMarcarFaltantes(host, line);
    },

    /** Naranja y no rojo: la señal no debe depender de distinguir el color, y
        la etiqueta ya lleva el asterisco. */
    _ygMarcarFaltantes(host, line) {
        for (const c of camposDe(line).filter((x) => x.req)) {
            const el = host.querySelector(`[data-yg-campo="${c.k}"]`);
            if (el) {
                el.classList.toggle("border-warning", !String(line[c.k] || "").trim());
            }
        }
    },
});
