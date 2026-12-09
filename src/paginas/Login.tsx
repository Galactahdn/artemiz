import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ReCAPTCHA from 'react-google-recaptcha';
import { api, obtenerMensajeError } from '../servicios/api';
import { authService } from '../servicios/auth.service';
import { useAuth } from '../contexto/AuthContext';
import { Modal } from '../componentes/Modal';
import { type UsuarioSesion } from '../types';
import { rutaInicioPorRol } from '../utilidades/rutaInicio';
import { NivelPassword, evaluarFuerzaPassword } from '../utilidades/password';

const CLAVE_SITIO_RECAPTCHA = (import.meta.env.VITE_RECAPTCHA_SITE_KEY ?? '').trim();
const CLAVE_SITIO_VALIDA = CLAVE_SITIO_RECAPTCHA.length === 40;
const CLAVE_USUARIO_RECORDADO = 'usuario_recordado_artemiz';

interface RespuestaLogin {
  accessToken: string;
  usuario: UsuarioSesion;
}

type PasoRecuperacion = 1 | 2 | 3;

export default function Login() {
  const navigate = useNavigate();
  const { iniciarSesion, cerrarSesion } = useAuth();
  const recaptchaRef = useRef<ReCAPTCHA>(null);

  const [username, setUsername] = useState(
    () => localStorage.getItem(CLAVE_USUARIO_RECORDADO) ?? '',
  );
  const [password, setPassword] = useState('');
  const [recordar, setRecordar] = useState(
    () => Boolean(localStorage.getItem(CLAVE_USUARIO_RECORDADO)),
  );
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaCompacto, setCaptchaCompacto] = useState(() => window.innerWidth < 460);
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  const [modalRecuperacion, setModalRecuperacion] = useState(false);
  const [pasoRecuperacion, setPasoRecuperacion] = useState<PasoRecuperacion>(1);
  const [identificadorRecuperacion, setIdentificadorRecuperacion] = useState('');
  const [codigoRecuperacion, setCodigoRecuperacion] = useState('');
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');
  const [mostrarNuevaPassword, setMostrarNuevaPassword] = useState(false);
  const [cargandoRecuperacion, setCargandoRecuperacion] = useState(false);
  const [errorRecuperacion, setErrorRecuperacion] = useState<string | null>(null);
  const [mensajeRecuperacion, setMensajeRecuperacion] = useState<string | null>(null);
  const [recuperacionExitosa, setRecuperacionExitosa] = useState(false);

  useEffect(() => {
    cerrarSesion();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    function actualizarTamanoCaptcha(): void {
      setCaptchaCompacto(window.innerWidth < 460);
    }

    window.addEventListener('resize', actualizarTamanoCaptcha);
    return () => window.removeEventListener('resize', actualizarTamanoCaptcha);
  }, []);

  function reiniciarCaptcha(): void {
    recaptchaRef.current?.reset();
    setCaptchaToken(null);
  }

  function limpiarRecuperacion(): void {
    setPasoRecuperacion(1);
    setIdentificadorRecuperacion('');
    setCodigoRecuperacion('');
    setNuevaPassword('');
    setConfirmarPassword('');
    setMostrarNuevaPassword(false);
    setCargandoRecuperacion(false);
    setErrorRecuperacion(null);
    setMensajeRecuperacion(null);
    setRecuperacionExitosa(false);
  }

  function abrirRecuperacion(): void {
    limpiarRecuperacion();
    setModalRecuperacion(true);
  }

  function cerrarRecuperacion(): void {
    setModalRecuperacion(false);
    limpiarRecuperacion();
  }

  function volverAlLogin(): void {
    cerrarRecuperacion();
    setPassword('');
    setError(null);
    reiniciarCaptcha();
  }

  function validarIdentificador(identificador: string): string | null {
    if (identificador.length < 3) {
      return 'Ingresa tu usuario o correo.';
    }

    if (identificador.length > 150) {
      return 'El usuario o correo no puede superar los 150 caracteres.';
    }

    return null;
  }

  async function manejarEnvio(evento: FormEvent): Promise<void> {
    evento.preventDefault();
    setError(null);

    const usuarioNormalizado = username.trim();

    if (usuarioNormalizado.length < 3) {
      setError('El usuario debe tener al menos 3 caracteres.');
      return;
    }

    if (usuarioNormalizado.length > 50) {
      setError('El usuario no puede superar los 50 caracteres.');
      return;
    }

    if (password.length < 8) {
      setError('La contrasena debe tener al menos 8 caracteres.');
      return;
    }

    if (password.length > 72) {
      setError('La contrasena no puede superar los 72 caracteres.');
      return;
    }

    if (!CLAVE_SITIO_VALIDA) {
      setError('La configuracion de reCAPTCHA no es valida. Contacte al administrador.');
      return;
    }

    if (!captchaToken) {
      setError('Debes completar el reCAPTCHA para ingresar.');
      return;
    }

    setCargando(true);

    try {
      const { data } = await api.post<RespuestaLogin>('/auth/login', {
        username: usuarioNormalizado,
        password,
        captchaToken,
      });

      if (recordar) {
        localStorage.setItem(CLAVE_USUARIO_RECORDADO, usuarioNormalizado);
      } else {
        localStorage.removeItem(CLAVE_USUARIO_RECORDADO);
      }

      reiniciarCaptcha();
      iniciarSesion(data.accessToken, data.usuario);
      navigate(rutaInicioPorRol(data.usuario.rol), { replace: true });
    } catch (err) {
      setError(
        obtenerMensajeError(
          err,
          'No se pudo iniciar sesion. Verifique sus credenciales.',
        ),
      );
      reiniciarCaptcha();
    } finally {
      setCargando(false);
    }
  }

  async function solicitarCodigo(): Promise<boolean> {
    setErrorRecuperacion(null);
    setMensajeRecuperacion(null);

    const identificador = identificadorRecuperacion.trim();
    const errorIdentificador = validarIdentificador(identificador);

    if (errorIdentificador) {
      setErrorRecuperacion(errorIdentificador);
      return false;
    }

    setCargandoRecuperacion(true);

    try {
      const respuesta = await authService.enviarCodigoRecuperacion({
        identifier: identificador,
      });
      setIdentificadorRecuperacion(identificador);
      setMensajeRecuperacion(respuesta.message);
      return true;
    } catch (err) {
      setErrorRecuperacion(
        obtenerMensajeError(err, 'No se pudo enviar el codigo de recuperacion.'),
      );
      return false;
    } finally {
      setCargandoRecuperacion(false);
    }
  }

  async function manejarSolicitudCodigo(evento: FormEvent): Promise<void> {
    evento.preventDefault();

    if (await solicitarCodigo()) {
      setCodigoRecuperacion('');
      setPasoRecuperacion(2);
    }
  }

  async function manejarReenviarCodigo(): Promise<void> {
    setCodigoRecuperacion('');

    if (await solicitarCodigo()) {
      setPasoRecuperacion(2);
    }
  }

  async function manejarVerificacionCodigo(evento: FormEvent): Promise<void> {
    evento.preventDefault();
    setErrorRecuperacion(null);

    const identificador = identificadorRecuperacion.trim();
    const codigo = codigoRecuperacion.trim();
    const errorIdentificador = validarIdentificador(identificador);

    if (errorIdentificador) {
      setErrorRecuperacion(errorIdentificador);
      setPasoRecuperacion(1);
      return;
    }

    if (!/^\d{6}$/.test(codigo)) {
      setErrorRecuperacion('Ingresa el codigo de 6 digitos que recibiste.');
      return;
    }

    setCargandoRecuperacion(true);

    try {
      const respuesta = await authService.verificarCodigoRecuperacion({
        identifier: identificador,
        code: codigo,
      });
      setMensajeRecuperacion(respuesta.message);
      setPasoRecuperacion(3);
    } catch (err) {
      setErrorRecuperacion(
        obtenerMensajeError(err, 'No se pudo verificar el codigo. Intenta nuevamente.'),
      );
    } finally {
      setCargandoRecuperacion(false);
    }
  }

  async function manejarRestablecerPassword(evento: FormEvent): Promise<void> {
    evento.preventDefault();
    setErrorRecuperacion(null);

    const identificador = identificadorRecuperacion.trim();
    const codigo = codigoRecuperacion.trim();
    const errorIdentificador = validarIdentificador(identificador);

    if (errorIdentificador) {
      setErrorRecuperacion(errorIdentificador);
      setPasoRecuperacion(1);
      return;
    }

    if (!/^\d{6}$/.test(codigo)) {
      setErrorRecuperacion('Vuelve al paso anterior e ingresa el codigo de 6 digitos.');
      setPasoRecuperacion(2);
      return;
    }

    if (nuevaPassword.length < 8) {
      setErrorRecuperacion('La nueva contrasena debe tener al menos 8 caracteres.');
      return;
    }

    if (nuevaPassword.length > 72) {
      setErrorRecuperacion('La nueva contrasena no puede superar los 72 caracteres.');
      return;
    }

    if (!/[A-Za-z]/.test(nuevaPassword)) {
      setErrorRecuperacion('La nueva contrasena debe incluir al menos una letra.');
      return;
    }

    if (!/[0-9]/.test(nuevaPassword)) {
      setErrorRecuperacion('La nueva contrasena debe incluir al menos un numero.');
      return;
    }

    if (nuevaPassword !== confirmarPassword) {
      setErrorRecuperacion('Las contrasenas no coinciden.');
      return;
    }

    if (evaluarFuerzaPassword(nuevaPassword).nivel === NivelPassword.DEBIL) {
      setErrorRecuperacion(
        'La contrasena es demasiado debil. Agrega mayusculas, numeros o simbolos.',
      );
      return;
    }

    setCargandoRecuperacion(true);

    try {
      const respuesta = await authService.restablecerPassword({
        identifier: identificador,
        code: codigo,
        newPassword: nuevaPassword,
      });
      setMensajeRecuperacion(respuesta.message);
      setRecuperacionExitosa(true);
      setCodigoRecuperacion('');
      setNuevaPassword('');
      setConfirmarPassword('');
    } catch (err) {
      setErrorRecuperacion(
        obtenerMensajeError(err, 'No se pudo restablecer la contrasena. Intenta nuevamente.'),
      );
    } finally {
      setCargandoRecuperacion(false);
    }
  }

  function volverAlPasoAnterior(): void {
    setPasoRecuperacion(2);
    setErrorRecuperacion(null);
    setMensajeRecuperacion(null);
  }

  const fuerzaNuevaPassword = evaluarFuerzaPassword(nuevaPassword);

  return (
    <div className="login-split-screen">
      <div className="login-panel-izquierdo">
        <div className="login-form-wrapper">
          <div className="text-center mb-4">
            <h2 className="artemiz-titulo-seccion mb-1">ARTEMIZ</h2>
            <p className="text-muted" style={{ fontSize: '0.98rem' }}>
              Ingreso al sistema de gestion
            </p>
          </div>

          {error && <div className="artemiz-alerta-banner mb-3">{error}</div>}

          <form onSubmit={(evento) => void manejarEnvio(evento)} noValidate>
            <div className="mb-3">
              <label className="form-label fw-semibold" htmlFor="loginUsuario">
                Usuario
              </label>
              <input
                id="loginUsuario"
                className="artemiz-input w-100"
                placeholder="Ingresa tu usuario"
                value={username}
                onChange={(evento) => setUsername(evento.target.value)}
                maxLength={50}
                autoComplete="username"
                required
              />
            </div>

            <div className="mb-3">
              <label className="form-label fw-semibold" htmlFor="loginPassword">
                Contrasena
              </label>
              <input
                id="loginPassword"
                type="password"
                className="artemiz-input w-100"
                placeholder="••••••••"
                value={password}
                onChange={(evento) => setPassword(evento.target.value)}
                minLength={8}
                maxLength={72}
                autoComplete="current-password"
                required
              />
            </div>

            <div className="d-flex align-items-center mb-3">
              <input
                type="checkbox"
                id="recordarSesion"
                className="form-check-input me-2"
                checked={recordar}
                onChange={(evento) => setRecordar(evento.target.checked)}
              />
              <label className="form-check-label" htmlFor="recordarSesion">
                Recordar usuario
              </label>
            </div>

            <div className="login-recaptcha mb-3">
              {CLAVE_SITIO_VALIDA ? (
                <ReCAPTCHA
                  ref={recaptchaRef}
                  sitekey={CLAVE_SITIO_RECAPTCHA}
                  hl="es"
                  theme="light"
                  size={captchaCompacto ? 'compact' : 'normal'}
                  onChange={(token) => setCaptchaToken(token)}
                  onExpired={() => setCaptchaToken(null)}
                  onErrored={() => {
                    setCaptchaToken(null);
                    setError('No se pudo cargar el reCAPTCHA. Intenta nuevamente.');
                  }}
                />
              ) : (
                <div className="artemiz-alerta-banner">
                  La clave de sitio de reCAPTCHA no esta configurada correctamente.
                </div>
              )}
            </div>

            <button type="submit" className="button-53 w-100" disabled={cargando}>
              {cargando ? 'Ingresando...' : 'Ingresar'}
            </button>
          </form>

          <div className="text-center mt-4">
            <button type="button" className="login-link-olvido" onClick={abrirRecuperacion}>
              ¿Olvidaste tu contrasena?
            </button>
          </div>

          <footer className="login-footer text-center text-muted">
            <small>© {new Date().getFullYear()} Artemiz</small>
          </footer>
        </div>
      </div>

      <div className="login-panel-derecho" />

      <Modal titulo="Recuperar contrasena" visible={modalRecuperacion} onCerrar={cerrarRecuperacion}>
        {recuperacionExitosa ? (
          <div>
            <div className="artemiz-kpi mb-3" style={{ textAlign: 'left' }}>
              <span className="artemiz-kpi-etiqueta">Contrasena actualizada</span>
              <span className="text-muted small d-block mt-2">
                {mensajeRecuperacion ?? 'Tu contrasena fue restablecida correctamente.'}
              </span>
            </div>
            <button type="button" className="button-53 w-100" onClick={volverAlLogin}>
              Volver al inicio de sesion
            </button>
          </div>
        ) : (
          <div>
            <p className="text-muted small mb-3">
              Paso {pasoRecuperacion} de 3: {pasoRecuperacion === 1
                ? 'solicita el codigo de recuperacion.'
                : pasoRecuperacion === 2
                  ? 'ingresa el codigo recibido en tu correo.'
                  : 'define y confirma tu nueva contrasena.'}
            </p>

            {errorRecuperacion && <div className="artemiz-alerta-banner mb-3">{errorRecuperacion}</div>}
            {mensajeRecuperacion && !errorRecuperacion && (
              <div className="artemiz-kpi mb-3" style={{ textAlign: 'left', padding: '0.85rem 1rem' }}>
                <span className="text-muted small">{mensajeRecuperacion}</span>
              </div>
            )}

            {pasoRecuperacion === 1 && (
              <form onSubmit={(evento) => void manejarSolicitudCodigo(evento)} noValidate>
                <label className="form-label fw-semibold" htmlFor="recuperacionIdentificador">
                  Usuario o correo
                </label>
                <input
                  id="recuperacionIdentificador"
                  className="artemiz-input w-100"
                  placeholder="Ingresa tu usuario o correo"
                  value={identificadorRecuperacion}
                  onChange={(evento) => setIdentificadorRecuperacion(evento.target.value)}
                  maxLength={150}
                  autoComplete="username"
                  required
                />
                <p className="text-muted small mt-2 mb-3">
                  Si los datos coinciden con una cuenta activa, recibiras un codigo valido por 15 minutos.
                </p>
                <button type="submit" className="button-53 w-100" disabled={cargandoRecuperacion}>
                  {cargandoRecuperacion ? 'Enviando codigo...' : 'Enviar codigo'}
                </button>
              </form>
            )}

            {pasoRecuperacion === 2 && (
              <form onSubmit={(evento) => void manejarVerificacionCodigo(evento)} noValidate>
                <p className="text-muted small mb-3">
                  Codigo enviado para <strong>{identificadorRecuperacion}</strong>.
                </p>

                <label className="form-label fw-semibold" htmlFor="recuperacionCodigo">
                  Codigo de verificacion
                </label>
                <input
                  id="recuperacionCodigo"
                  className="artemiz-input w-100"
                  placeholder="Ingresa el codigo de 6 digitos"
                  value={codigoRecuperacion}
                  onChange={(evento) =>
                    setCodigoRecuperacion(evento.target.value.replace(/\D/g, '').slice(0, 6))
                  }
                  maxLength={6}
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  required
                />

                <button
                  type="submit"
                  className="button-53 w-100 mt-3"
                  disabled={cargandoRecuperacion}
                >
                  {cargandoRecuperacion ? 'Verificando...' : 'Verificar codigo'}
                </button>

                <div className="d-flex gap-2 flex-column flex-sm-row mt-2">
                  <button
                    type="button"
                    className="button-53 button-53-secundario w-100"
                    onClick={() => void manejarReenviarCodigo()}
                    disabled={cargandoRecuperacion}
                  >
                    Reenviar codigo
                  </button>
                  <button
                    type="button"
                    className="button-53 button-53-secundario w-100"
                    onClick={() => {
                      setPasoRecuperacion(1);
                      setCodigoRecuperacion('');
                      setErrorRecuperacion(null);
                      setMensajeRecuperacion(null);
                    }}
                    disabled={cargandoRecuperacion}
                  >
                    Volver
                  </button>
                </div>
              </form>
            )}

            {pasoRecuperacion === 3 && (
              <form onSubmit={(evento) => void manejarRestablecerPassword(evento)} noValidate>
                <p className="text-muted small mb-3">
                  Cuenta: <strong>{identificadorRecuperacion}</strong>.
                </p>

                <label className="form-label fw-semibold" htmlFor="recuperacionPassword">
                  Nueva contrasena
                </label>
                <input
                  id="recuperacionPassword"
                  type={mostrarNuevaPassword ? 'text' : 'password'}
                  className="artemiz-input w-100"
                  value={nuevaPassword}
                  onChange={(evento) => setNuevaPassword(evento.target.value)}
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  required
                />

                {nuevaPassword && (
                  <div className="password-strength">
                    <div className="password-strength-barra">
                      <div
                        className={`password-strength-relleno password-strength-relleno--${fuerzaNuevaPassword.nivel}`}
                        style={{ width: `${fuerzaNuevaPassword.porcentaje}%` }}
                      />
                    </div>
                    <span
                      className={`password-strength-etiqueta password-strength-etiqueta--${fuerzaNuevaPassword.nivel}`}
                    >
                      Seguridad {fuerzaNuevaPassword.etiqueta}
                    </span>
                  </div>
                )}

                <small className="text-muted d-block mb-3">
                  Minimo 8 caracteres, con al menos una letra y un numero.
                </small>

                <label className="form-label fw-semibold" htmlFor="recuperacionPasswordConfirmacion">
                  Confirmar nueva contrasena
                </label>
                <input
                  id="recuperacionPasswordConfirmacion"
                  type={mostrarNuevaPassword ? 'text' : 'password'}
                  className="artemiz-input w-100"
                  value={confirmarPassword}
                  onChange={(evento) => setConfirmarPassword(evento.target.value)}
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  required
                />

                <div className="form-check mb-3 mt-2">
                  <input
                    className="form-check-input"
                    type="checkbox"
                    id="mostrarNuevaPassword"
                    checked={mostrarNuevaPassword}
                    onChange={(evento) => setMostrarNuevaPassword(evento.target.checked)}
                  />
                  <label className="form-check-label" htmlFor="mostrarNuevaPassword">
                    Mostrar contrasena
                  </label>
                </div>

                <div className="d-flex gap-2 flex-column flex-sm-row">
                  <button
                    type="button"
                    className="button-53 button-53-secundario w-100"
                    onClick={volverAlPasoAnterior}
                    disabled={cargandoRecuperacion}
                  >
                    Volver
                  </button>
                  <button type="submit" className="button-53 w-100" disabled={cargandoRecuperacion}>
                    {cargandoRecuperacion ? 'Actualizando...' : 'Restablecer contrasena'}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
