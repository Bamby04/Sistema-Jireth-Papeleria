// Healthcheck: confirma que la API del sistema responde
export default function handler(req, res) {
  res.status(200).json({
    estado: 'ok',
    servicio: 'sistema-jireht',
    fecha: new Date().toISOString(),
  })
}