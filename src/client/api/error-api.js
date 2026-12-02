/** Códigos que produce el propio cliente cuando no llega un error del contrato. */
export const CODIGOS_CLIENTE = Object.freeze({
  SIN_CONEXION: 'SIN_CONEXION',
  RESPUESTA_INVALIDA: 'RESPUESTA_INVALIDA',
});

/** Cualquier fallo al hablar con la API. `message` se puede mostrar al jugador. */
export class ErrorApi extends Error {
  /**
   * @param {string} codigo Código del contrato o de CODIGOS_CLIENTE.
   * @param {string} mensaje
   * @param {number | null} [estadoHttp] Es null si no hubo respuesta del servidor.
   */
  constructor(codigo, mensaje, estadoHttp = null) {
    super(mensaje);
    this.name = 'ErrorApi';
    this.codigo = codigo;
    this.estadoHttp = estadoHttp;
  }
}
