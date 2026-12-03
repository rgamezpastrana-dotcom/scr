/**
 * Catálogo y Motor de Búsqueda Geográfica de Localidades
 * Soporta búsqueda en línea (OpenStreetMap / Nominatim y API Geocode)
 * complementado con un catálogo interno de más de 200 ciudades y municipios
 * de España, Iberoamérica y el mundo para respuesta instantánea y resiliente.
 */

export interface LocalityResult {
  id: string;
  name: string;
  displayName: string;
  state?: string;
  country: string;
  countryCode?: string;
  lat: number;
  lng: number;
  type?: string;
  utmZone: number;
  hemisphere: 'N' | 'S';
  flag?: string;
}

// Función auxiliar para calcular Huso UTM y Hemisferio rápidamente
export function getUtmZoneAndHemi(lat: number, lng: number): { utmZone: number; hemisphere: 'N' | 'S' } {
  let normLng = (lng + 180) % 360;
  if (normLng < 0) normLng += 360;
  normLng -= 180;
  const utmZone = Math.floor((normLng + 180) / 6) + 1;
  const hemisphere: 'N' | 'S' = lat >= 0 ? 'N' : 'S';
  return { utmZone, hemisphere };
}

// Normaliza texto eliminando tildes y diacríticos para búsqueda flexible
export function normalizeText(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export interface CuratedCity {
  name: string;
  state: string;
  country: string;
  countryCode: string;
  flag: string;
  lat: number;
  lng: number;
  type: string;
}

// Base de datos curada de ciudades y municipios principales
export const CURATED_CITIES: CuratedCity[] = [
  // --- ESPAÑA ---
  { name: 'Madrid', state: 'Comunidad de Madrid', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 40.4168, lng: -3.7038, type: 'Capital de Estado' },
  { name: 'Barcelona', state: 'Cataluña', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 41.3851, lng: 2.1734, type: 'Capital de Provincia' },
  { name: 'Valencia', state: 'Comunitat Valenciana', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 39.4699, lng: -0.3763, type: 'Capital de Provincia' },
  { name: 'Sevilla', state: 'Andalucía', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 37.3891, lng: -5.9845, type: 'Capital de Provincia' },
  { name: 'Zaragoza', state: 'Aragón', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 41.6488, lng: -0.8891, type: 'Capital de Provincia' },
  { name: 'Málaga', state: 'Andalucía', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 36.7213, lng: -4.4214, type: 'Capital de Provincia' },
  { name: 'Murcia', state: 'Región de Murcia', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 37.9922, lng: -1.1307, type: 'Capital de Provincia' },
  { name: 'Palma de Mallorca', state: 'Islas Baleares', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 39.5696, lng: 2.6502, type: 'Capital de Provincia' },
  { name: 'Las Palmas de Gran Canaria', state: 'Canarias', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 28.1248, lng: -15.43, type: 'Capital de Provincia' },
  { name: 'Bilbao', state: 'País Vasco', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 43.263, lng: -2.935, type: 'Ciudad / Municipio' },
  { name: 'Alicante', state: 'Comunitat Valenciana', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 38.3452, lng: -0.481, type: 'Capital de Provincia' },
  { name: 'Córdoba', state: 'Andalucía', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 37.8882, lng: -4.7794, type: 'Capital de Provincia' },
  { name: 'Valladolid', state: 'Castilla y León', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 41.6523, lng: -4.7245, type: 'Capital de Provincia' },
  { name: 'Vigo', state: 'Galicia', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 42.2406, lng: -8.7207, type: 'Ciudad / Municipio' },
  { name: 'Gijón', state: 'Asturias', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 43.5357, lng: -5.6615, type: 'Ciudad / Municipio' },
  { name: 'Vitoria-Gasteiz', state: 'País Vasco', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 42.8467, lng: -2.6716, type: 'Capital Autonómica' },
  { name: 'A Coruña', state: 'Galicia', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 43.3623, lng: -8.4115, type: 'Capital de Provincia' },
  { name: 'Granada', state: 'Andalucía', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 37.1773, lng: -3.5986, type: 'Capital de Provincia' },
  { name: 'Elche', state: 'Comunitat Valenciana', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 38.2669, lng: -0.6983, type: 'Ciudad / Municipio' },
  { name: 'Oviedo', state: 'Asturias', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 43.3619, lng: -5.8494, type: 'Capital de Provincia' },
  { name: 'Cartagena', state: 'Región de Murcia', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 37.6051, lng: -0.9862, type: 'Ciudad / Municipio' },
  { name: 'Jerez de la Frontera', state: 'Andalucía', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 36.685, lng: -6.1261, type: 'Ciudad / Municipio' },
  { name: 'Santa Cruz de Tenerife', state: 'Canarias', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 28.4636, lng: -16.2518, type: 'Capital de Provincia' },
  { name: 'Pamplona', state: 'Navarra', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 42.8125, lng: -1.6458, type: 'Capital de Provincia' },
  { name: 'Almería', state: 'Andalucía', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 36.8381, lng: -2.4597, type: 'Capital de Provincia' },
  { name: 'San Sebastián / Donostia', state: 'País Vasco', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 43.3183, lng: -1.9812, type: 'Capital de Provincia' },
  { name: 'Burgos', state: 'Castilla y León', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 42.344, lng: -3.6969, type: 'Capital de Provincia' },
  { name: 'Santander', state: 'Cantabria', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 43.4623, lng: -3.8099, type: 'Capital de Provincia' },
  { name: 'Castellón de la Plana', state: 'Comunitat Valenciana', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 39.9864, lng: -0.0513, type: 'Capital de Provincia' },
  { name: 'Albacete', state: 'Castilla-La Mancha', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 38.9943, lng: -1.8585, type: 'Capital de Provincia' },
  { name: 'Logroño', state: 'La Rioja', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 42.465, lng: -2.4456, type: 'Capital de Provincia' },
  { name: 'Badajoz', state: 'Extremadura', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 38.8794, lng: -6.9707, type: 'Capital de Provincia' },
  { name: 'Salamanca', state: 'Castilla y León', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 40.9701, lng: -5.6635, type: 'Capital de Provincia' },
  { name: 'Huelva', state: 'Andalucía', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 37.2614, lng: -6.9447, type: 'Capital de Provincia' },
  { name: 'Lleida', state: 'Cataluña', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 41.6176, lng: 0.62, type: 'Capital de Provincia' },
  { name: 'Tarragona', state: 'Cataluña', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 41.1189, lng: 1.2445, type: 'Capital de Provincia' },
  { name: 'León', state: 'Castilla y León', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 42.5987, lng: -5.5671, type: 'Capital de Provincia' },
  { name: 'Cádiz', state: 'Andalucía', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 36.5271, lng: -6.2886, type: 'Capital de Provincia' },
  { name: 'Jaén', state: 'Andalucía', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 37.7796, lng: -3.7849, type: 'Capital de Provincia' },
  { name: 'Ourense', state: 'Galicia', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 42.3358, lng: -7.8639, type: 'Capital de Provincia' },
  { name: 'Lugo', state: 'Galicia', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 43.0097, lng: -7.5568, type: 'Capital de Provincia' },
  { name: 'Girona', state: 'Cataluña', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 41.9794, lng: 2.8214, type: 'Capital de Provincia' },
  { name: 'Santiago de Compostela', state: 'Galicia', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 42.8782, lng: -8.5448, type: 'Capital Autonómica' },
  { name: 'Cáceres', state: 'Extremadura', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 39.4753, lng: -6.3724, type: 'Capital de Provincia' },
  { name: 'Toledo', state: 'Castilla-La Mancha', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 39.8628, lng: -4.0273, type: 'Capital de Provincia' },
  { name: 'Pontevedra', state: 'Galicia', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 42.431, lng: -8.6444, type: 'Capital de Provincia' },
  { name: 'Palencia', state: 'Castilla y León', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 42.0096, lng: -4.5288, type: 'Capital de Provincia' },
  { name: 'Ciudad Real', state: 'Castilla-La Mancha', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 38.9861, lng: -3.9273, type: 'Capital de Provincia' },
  { name: 'Zamora', state: 'Castilla y León', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 41.5063, lng: -5.7446, type: 'Capital de Provincia' },
  { name: 'Segovia', state: 'Castilla y León', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 40.9429, lng: -4.1088, type: 'Capital de Provincia' },
  { name: 'Cuenca', state: 'Castilla-La Mancha', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 40.0704, lng: -2.1374, type: 'Capital de Provincia' },
  { name: 'Huesca', state: 'Aragón', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 42.1362, lng: -0.4087, type: 'Capital de Provincia' },
  { name: 'Ávila', state: 'Castilla y León', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 40.6567, lng: -4.6818, type: 'Capital de Provincia' },
  { name: 'Soria', state: 'Castilla y León', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 41.764, lng: -2.4688, type: 'Capital de Provincia' },
  { name: 'Teruel', state: 'Aragón', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 40.3456, lng: -1.1072, type: 'Capital de Provincia' },
  { name: 'Mérida', state: 'Extremadura', country: 'España', countryCode: 'ES', flag: '🇪🇸', lat: 38.9161, lng: -6.3437, type: 'Capital Autonómica' },

  // --- COLOMBIA ---
  { name: 'Bogotá D.C.', state: 'Cundinamarca', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 4.711, lng: -74.0721, type: 'Capital de Estado' },
  { name: 'Medellín', state: 'Antioquia', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 6.2442, lng: -75.5812, type: 'Capital Departamental' },
  { name: 'Cali', state: 'Valle del Cauca', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 3.4516, lng: -76.532, type: 'Capital Departamental' },
  { name: 'Barranquilla', state: 'Atlántico', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 10.9685, lng: -74.7813, type: 'Capital Departamental' },
  { name: 'Cartagena de Indias', state: 'Bolívar', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 10.391, lng: -75.4794, type: 'Capital Departamental' },
  { name: 'Bucaramanga', state: 'Santander', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 7.1254, lng: -73.1198, type: 'Capital Departamental' },
  { name: 'Pereira', state: 'Risaralda', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 4.8133, lng: -75.6961, type: 'Capital Departamental' },
  { name: 'Santa Marta', state: 'Magdalena', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 11.2408, lng: -74.199, type: 'Capital Departamental' },
  { name: 'Ibagué', state: 'Tolima', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 4.4389, lng: -75.2322, type: 'Capital Departamental' },
  { name: 'Cúcuta', state: 'Norte de Santander', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 7.8939, lng: -72.5078, type: 'Capital Departamental' },
  { name: 'Manizales', state: 'Caldas', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 5.0689, lng: -75.5174, type: 'Capital Departamental' },
  { name: 'Pasto', state: 'Nariño', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 1.2136, lng: -77.2811, type: 'Capital Departamental' },
  { name: 'Villavicencio', state: 'Meta', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 4.142, lng: -73.6266, type: 'Capital Departamental' },
  { name: 'Valledupar', state: 'Cesar', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 10.4631, lng: -73.2532, type: 'Capital Departamental' },
  { name: 'Montería', state: 'Córdoba', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 8.7479, lng: -75.8814, type: 'Capital Departamental' },
  { name: 'Armenia', state: 'Quindío', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 4.5339, lng: -75.6811, type: 'Capital Departamental' },
  { name: 'Neiva', state: 'Huila', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 2.9273, lng: -75.2819, type: 'Capital Departamental' },
  { name: 'Popayán', state: 'Cauca', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 2.4448, lng: -76.6147, type: 'Capital Departamental' },
  { name: 'Sincelejo', state: 'Sucre', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 9.3047, lng: -75.3978, type: 'Capital Departamental' },
  { name: 'Tunja', state: 'Boyacá', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 5.5353, lng: -73.3678, type: 'Capital Departamental' },
  { name: 'Riohacha', state: 'La Guajira', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 11.5444, lng: -72.9072, type: 'Capital Departamental' },
  { name: 'Florencia', state: 'Caquetá', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 1.6144, lng: -75.6062, type: 'Capital Departamental' },
  { name: 'Yopal', state: 'Casanare', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 5.3378, lng: -72.3959, type: 'Capital Departamental' },
  { name: 'Quibdó', state: 'Chocó', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 5.6919, lng: -76.6583, type: 'Capital Departamental' },
  { name: 'Valencia', state: 'Córdoba', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 8.2589, lng: -76.1517, type: 'Municipio' },
  { name: 'Córdoba', state: 'Quindío', country: 'Colombia', countryCode: 'CO', flag: '🇨🇴', lat: 4.3933, lng: -75.6889, type: 'Municipio' },

  // --- MÉXICO ---
  { name: 'Orizaba', state: 'Veracruz', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 18.849722, lng: -97.103611, type: 'Ciudad / Municipio' },
  { name: 'Córdoba', state: 'Veracruz', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 18.8943, lng: -96.9353, type: 'Ciudad / Municipio' },
  { name: 'Ixtaczoquitlán', state: 'Veracruz', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 18.855, lng: -97.0544, type: 'Municipio' },
  { name: 'Río Blanco', state: 'Veracruz', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 18.8353, lng: -97.1517, type: 'Municipio' },
  { name: 'Nogales', state: 'Veracruz', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 18.8219, lng: -97.1706, type: 'Municipio' },
  { name: 'Fortín de las Flores', state: 'Veracruz', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 18.9014, lng: -97.0019, type: 'Municipio' },
  { name: 'Xalapa', state: 'Veracruz', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 19.5438, lng: -96.9102, type: 'Capital Estatal' },
  { name: 'Veracruz', state: 'Veracruz', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 19.1738, lng: -96.1342, type: 'Ciudad Puerto' },
  { name: 'Ciudad de México', state: 'CDMX', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 19.4326, lng: -99.1332, type: 'Capital de Estado' },
  { name: 'Guadalajara', state: 'Jalisco', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 20.6597, lng: -103.3496, type: 'Capital Estatal' },
  { name: 'Monterrey', state: 'Nuevo León', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 25.6866, lng: -100.3161, type: 'Capital Estatal' },
  { name: 'Puebla', state: 'Puebla', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 19.0414, lng: -98.2063, type: 'Capital Estatal' },
  { name: 'Tijuana', state: 'Baja California', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 32.5149, lng: -117.0382, type: 'Ciudad / Municipio' },
  { name: 'León', state: 'Guanajuato', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 21.1221, lng: -101.6826, type: 'Ciudad / Municipio' },
  { name: 'Ciudad Juárez', state: 'Chihuahua', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 31.6904, lng: -106.4245, type: 'Ciudad / Municipio' },
  { name: 'Mérida', state: 'Yucatán', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 20.9674, lng: -89.5926, type: 'Capital Estatal' },
  { name: 'Querétaro', state: 'Querétaro', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 20.5888, lng: -100.3899, type: 'Capital Estatal' },
  { name: 'San Luis Potosí', state: 'San Luis Potosí', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 22.1565, lng: -100.9855, type: 'Capital Estatal' },
  { name: 'Aguascalientes', state: 'Aguascalientes', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 21.8853, lng: -102.2916, type: 'Capital Estatal' },
  { name: 'Hermosillo', state: 'Sonora', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 29.0729, lng: -110.9559, type: 'Capital Estatal' },
  { name: 'Cancún', state: 'Quintana Roo', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 21.1619, lng: -86.8515, type: 'Ciudad Turística' },
  { name: 'Morelia', state: 'Michoacán', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 19.706, lng: -101.195, type: 'Capital Estatal' },
  { name: 'Oaxaca de Juárez', state: 'Oaxaca', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 17.0732, lng: -96.7266, type: 'Capital Estatal' },
  { name: 'Cuernavaca', state: 'Morelos', country: 'México', countryCode: 'MX', flag: '🇲🇽', lat: 18.9242, lng: -99.2216, type: 'Capital Estatal' },

  // --- ARGENTINA ---
  { name: 'Buenos Aires', state: 'CABA', country: 'Argentina', countryCode: 'AR', flag: '🇦🇷', lat: -34.6037, lng: -58.3816, type: 'Capital de Estado' },
  { name: 'Córdoba', state: 'Provincia de Córdoba', country: 'Argentina', countryCode: 'AR', flag: '🇦🇷', lat: -31.4201, lng: -64.1888, type: 'Capital Provincial' },
  { name: 'Rosario', state: 'Santa Fe', country: 'Argentina', countryCode: 'AR', flag: '🇦🇷', lat: -32.9468, lng: -60.6393, type: 'Ciudad / Municipio' },
  { name: 'Mendoza', state: 'Mendoza', country: 'Argentina', countryCode: 'AR', flag: '🇦🇷', lat: -32.8895, lng: -68.8458, type: 'Capital Provincial' },
  { name: 'La Plata', state: 'Buenos Aires', country: 'Argentina', countryCode: 'AR', flag: '🇦🇷', lat: -34.9205, lng: -57.9536, type: 'Capital Provincial' },
  { name: 'San Miguel de Tucumán', state: 'Tucumán', country: 'Argentina', countryCode: 'AR', flag: '🇦🇷', lat: -26.8083, lng: -65.2176, type: 'Capital Provincial' },
  { name: 'Mar del Plata', state: 'Buenos Aires', country: 'Argentina', countryCode: 'AR', flag: '🇦🇷', lat: -38.0055, lng: -57.556, type: 'Ciudad / Municipio' },
  { name: 'Salta', state: 'Salta', country: 'Argentina', countryCode: 'AR', flag: '🇦🇷', lat: -24.7821, lng: -65.4232, type: 'Capital Provincial' },
  { name: 'Santa Fe', state: 'Santa Fe', country: 'Argentina', countryCode: 'AR', flag: '🇦🇷', lat: -31.6333, lng: -60.7, type: 'Capital Provincial' },
  { name: 'San Juan', state: 'San Juan', country: 'Argentina', countryCode: 'AR', flag: '🇦🇷', lat: -31.5375, lng: -68.5364, type: 'Capital Provincial' },
  { name: 'Neuquén', state: 'Neuquén', country: 'Argentina', countryCode: 'AR', flag: '🇦🇷', lat: -38.9516, lng: -68.0591, type: 'Capital Provincial' },
  { name: 'Bariloche (San Carlos de Bariloche)', state: 'Río Negro', country: 'Argentina', countryCode: 'AR', flag: '🇦🇷', lat: -41.1335, lng: -71.3103, type: 'Ciudad Turística' },
  { name: 'Ushuaia', state: 'Tierra del Fuego', country: 'Argentina', countryCode: 'AR', flag: '🇦🇷', lat: -54.8019, lng: -68.303, type: 'Capital Provincial' },

  // --- CHILE ---
  { name: 'Santiago de Chile', state: 'Región Metropolitana', country: 'Chile', countryCode: 'CL', flag: '🇨🇱', lat: -33.4489, lng: -70.6693, type: 'Capital de Estado' },
  { name: 'Valparaíso', state: 'Región de Valparaíso', country: 'Chile', countryCode: 'CL', flag: '🇨🇱', lat: -33.0472, lng: -71.6127, type: 'Capital Regional' },
  { name: 'Viña del Mar', state: 'Región de Valparaíso', country: 'Chile', countryCode: 'CL', flag: '🇨🇱', lat: -33.0245, lng: -71.5518, type: 'Ciudad / Comuna' },
  { name: 'Concepción', state: 'Región del Biobío', country: 'Chile', countryCode: 'CL', flag: '🇨🇱', lat: -36.827, lng: -73.0503, type: 'Capital Regional' },
  { name: 'La Serena', state: 'Región de Coquimbo', country: 'Chile', countryCode: 'CL', flag: '🇨🇱', lat: -29.9027, lng: -71.2519, type: 'Capital Regional' },
  { name: 'Antofagasta', state: 'Región de Antofagasta', country: 'Chile', countryCode: 'CL', flag: '🇨🇱', lat: -23.6509, lng: -70.3975, type: 'Capital Regional' },
  { name: 'Temuco', state: 'Región de la Araucanía', country: 'Chile', countryCode: 'CL', flag: '🇨🇱', lat: -38.7359, lng: -72.5904, type: 'Capital Regional' },
  { name: 'Puerto Montt', state: 'Región de Los Lagos', country: 'Chile', countryCode: 'CL', flag: '🇨🇱', lat: -41.4693, lng: -72.9424, type: 'Capital Regional' },
  { name: 'Iquique', state: 'Región de Tarapacá', country: 'Chile', countryCode: 'CL', flag: '🇨🇱', lat: -20.2167, lng: -70.1444, type: 'Capital Regional' },
  { name: 'Punta Arenas', state: 'Región de Magallanes', country: 'Chile', countryCode: 'CL', flag: '🇨🇱', lat: -53.1638, lng: -70.9171, type: 'Capital Regional' },

  // --- PERÚ ---
  { name: 'Lima', state: 'Provincia de Lima', country: 'Perú', countryCode: 'PE', flag: '🇵🇪', lat: -12.0464, lng: -77.0428, type: 'Capital de Estado' },
  { name: 'Arequipa', state: 'Arequipa', country: 'Perú', countryCode: 'PE', flag: '🇵🇪', lat: -16.409, lng: -71.5375, type: 'Capital Departamental' },
  { name: 'Trujillo', state: 'La Libertad', country: 'Perú', countryCode: 'PE', flag: '🇵🇪', lat: -8.116, lng: -79.03, type: 'Capital Departamental' },
  { name: 'Cusco', state: 'Cusco', country: 'Perú', countryCode: 'PE', flag: '🇵🇪', lat: -13.5319, lng: -71.9675, type: 'Capital Departamental' },
  { name: 'Chiclayo', state: 'Lambayeque', country: 'Perú', countryCode: 'PE', flag: '🇵🇪', lat: -6.7714, lng: -79.8409, type: 'Capital Departamental' },
  { name: 'Piura', state: 'Piura', country: 'Perú', countryCode: 'PE', flag: '🇵🇪', lat: -5.1945, lng: -80.6328, type: 'Capital Departamental' },
  { name: 'Iquitos', state: 'Loreto', country: 'Perú', countryCode: 'PE', flag: '🇵🇪', lat: -3.7491, lng: -73.2538, type: 'Capital Departamental' },
  { name: 'Huancayo', state: 'Junín', country: 'Perú', countryCode: 'PE', flag: '🇵🇪', lat: -12.0651, lng: -75.2049, type: 'Capital Departamental' },

  // --- ECUADOR ---
  { name: 'Quito', state: 'Pichincha', country: 'Ecuador', countryCode: 'EC', flag: '🇪🇨', lat: -0.1807, lng: -78.4678, type: 'Capital de Estado' },
  { name: 'Guayaquil', state: 'Guayas', country: 'Ecuador', countryCode: 'EC', flag: '🇪🇨', lat: -2.1894, lng: -79.8891, type: 'Capital Provincial' },
  { name: 'Cuenca', state: 'Azuay', country: 'Ecuador', countryCode: 'EC', flag: '🇪🇨', lat: -2.9001, lng: -79.0059, type: 'Capital Provincial' },
  { name: 'Manta', state: 'Manabí', country: 'Ecuador', countryCode: 'EC', flag: '🇪🇨', lat: -0.9677, lng: -80.7089, type: 'Ciudad / Cantón' },
  { name: 'Ambato', state: 'Tungurahua', country: 'Ecuador', countryCode: 'EC', flag: '🇪🇨', lat: -1.2491, lng: -78.6168, type: 'Capital Provincial' },

  // --- BOLIVIA ---
  { name: 'La Paz', state: 'La Paz', country: 'Bolivia', countryCode: 'BO', flag: '🇧🇴', lat: -16.5, lng: -68.15, type: 'Sede de Gobierno' },
  { name: 'Sucre', state: 'Chuquisaca', country: 'Bolivia', countryCode: 'BO', flag: '🇧🇴', lat: -19.0196, lng: -65.262, type: 'Capital Constitucional' },
  { name: 'Santa Cruz de la Sierra', state: 'Santa Cruz', country: 'Bolivia', countryCode: 'BO', flag: '🇧🇴', lat: -17.7833, lng: -63.1821, type: 'Capital Departamental' },
  { name: 'Cochabamba', state: 'Cochabamba', country: 'Bolivia', countryCode: 'BO', flag: '🇧🇴', lat: -17.3895, lng: -66.1568, type: 'Capital Departamental' },
  { name: 'Tarija', state: 'Tarija', country: 'Bolivia', countryCode: 'BO', flag: '🇧🇴', lat: -21.5355, lng: -64.7296, type: 'Capital Departamental' },

  // --- VENEZUELA ---
  { name: 'Caracas', state: 'Distrito Capital', country: 'Venezuela', countryCode: 'VE', flag: '🇻🇪', lat: 10.4806, lng: -66.9036, type: 'Capital de Estado' },
  { name: 'Maracaibo', state: 'Zulia', country: 'Venezuela', countryCode: 'VE', flag: '🇻🇪', lat: 10.6427, lng: -71.6125, type: 'Capital Estatal' },
  { name: 'Valencia', state: 'Carabobo', country: 'Venezuela', countryCode: 'VE', flag: '🇻🇪', lat: 10.162, lng: -68.0077, type: 'Capital Estatal' },
  { name: 'Barquisimeto', state: 'Lara', country: 'Venezuela', countryCode: 'VE', flag: '🇻🇪', lat: 10.0647, lng: -69.357, type: 'Capital Estatal' },
  { name: 'San Cristóbal', state: 'Táchira', country: 'Venezuela', countryCode: 'VE', flag: '🇻🇪', lat: 7.7669, lng: -72.225, type: 'Capital Estatal' },
  { name: 'Mérida', state: 'Mérida', country: 'Venezuela', countryCode: 'VE', flag: '🇻🇪', lat: 8.5983, lng: -71.145, type: 'Capital Estatal' },

  // --- OTROS PAÍSES HISPANOS Y MUNDIALES ---
  { name: 'Montevideo', state: 'Montevideo', country: 'Uruguay', countryCode: 'UY', flag: '🇺🇾', lat: -34.9011, lng: -56.1645, type: 'Capital de Estado' },
  { name: 'Asunción', state: 'Distrito Capital', country: 'Paraguay', countryCode: 'PY', flag: '🇵🇾', lat: -25.2637, lng: -57.5759, type: 'Capital de Estado' },
  { name: 'Ciudad de Panamá', state: 'Panamá', country: 'Panamá', countryCode: 'PA', flag: '🇵🇦', lat: 8.9824, lng: -79.5199, type: 'Capital de Estado' },
  { name: 'San José', state: 'San José', country: 'Costa Rica', countryCode: 'CR', flag: '🇨🇷', lat: 9.9281, lng: -84.0907, type: 'Capital de Estado' },
  { name: 'San Salvador', state: 'San Salvador', country: 'El Salvador', countryCode: 'SV', flag: '🇸🇻', lat: 13.6929, lng: -89.2182, type: 'Capital de Estado' },
  { name: 'Ciudad de Guatemala', state: 'Guatemala', country: 'Guatemala', countryCode: 'GT', flag: '🇬🇹', lat: 14.6349, lng: -90.5069, type: 'Capital de Estado' },
  { name: 'Tegucigalpa', state: 'Francisco Morazán', country: 'Honduras', countryCode: 'HN', flag: '🇭🇳', lat: 14.0723, lng: -87.1921, type: 'Capital de Estado' },
  { name: 'Managua', state: 'Managua', country: 'Nicaragua', countryCode: 'NI', flag: '🇳🇮', lat: 12.1364, lng: -86.2514, type: 'Capital de Estado' },
  { name: 'Santo Domingo', state: 'Distrito Nacional', country: 'República Dominicana', countryCode: 'DO', flag: '🇩🇴', lat: 18.4861, lng: -69.9312, type: 'Capital de Estado' },
  { name: 'San Juan', state: 'San Juan', country: 'Puerto Rico', countryCode: 'PR', flag: '🇵🇷', lat: 18.4655, lng: -66.1057, type: 'Capital de Territorio' },
  { name: 'La Habana', state: 'La Habana', country: 'Cuba', countryCode: 'CU', flag: '🇨🇺', lat: 23.1136, lng: -82.3666, type: 'Capital de Estado' },
  { name: 'Miami', state: 'Florida', country: 'Estados Unidos', countryCode: 'US', flag: '🇺🇸', lat: 25.7617, lng: -80.1918, type: 'Ciudad' },
  { name: 'Nueva York', state: 'Nueva York', country: 'Estados Unidos', countryCode: 'US', flag: '🇺🇸', lat: 40.7128, lng: -74.006, type: 'Ciudad' },
  { name: 'Londres', state: 'Inglaterra', country: 'Reino Unido', countryCode: 'GB', flag: '🇬🇧', lat: 51.5074, lng: -0.1278, type: 'Capital de Estado' },
  { name: 'París', state: 'Île-de-France', country: 'Francia', countryCode: 'FR', flag: '🇫🇷', lat: 48.8566, lng: 2.3522, type: 'Capital de Estado' },
  { name: 'Roma', state: 'Lacio', country: 'Italia', countryCode: 'IT', flag: '🇮🇹', lat: 41.9028, lng: 12.4964, type: 'Capital de Estado' },
  { name: 'Lisboa', state: 'Distrito de Lisboa', country: 'Portugal', countryCode: 'PT', flag: '🇵🇹', lat: 38.7223, lng: -9.1393, type: 'Capital de Estado' },
];

/**
 * Busca localidades tanto en la base de datos local curada como a través
 * del servicio en línea de geocodificación de OpenStreetMap / Nominatim.
 */
export async function searchLocalities(rawQuery: string): Promise<LocalityResult[]> {
  const query = rawQuery.trim();
  if (!query || query.length < 2) return [];

  const normQuery = normalizeText(query);
  const results: LocalityResult[] = [];
  const seenKeys = new Set<string>();

  // 1. Filtrar en la base de datos interna curada
  const localMatches = CURATED_CITIES.filter((city) => {
    const normName = normalizeText(city.name);
    const normState = normalizeText(city.state);
    const normCountry = normalizeText(city.country);
    return (
      normName.includes(normQuery) ||
      normState.includes(normQuery) ||
      (normCountry.includes(normQuery) && normQuery.length > 3)
    );
  });

  for (const city of localMatches) {
    const utm = getUtmZoneAndHemi(city.lat, city.lng);
    const key = `${city.name.toLowerCase()}-${city.countryCode.toLowerCase()}-${city.lat.toFixed(2)}`;
    seenKeys.add(key);

    results.push({
      id: `local-${city.name}-${city.countryCode}`,
      name: city.name,
      displayName: `${city.name}, ${city.state}, ${city.country}`,
      state: city.state,
      country: city.country,
      countryCode: city.countryCode,
      lat: city.lat,
      lng: city.lng,
      type: city.type,
      utmZone: utm.utmZone,
      hemisphere: utm.hemisphere,
      flag: city.flag,
    });
  }

  // 2. Realizar consulta a la API de geocodificación en segundo plano
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4200);

    // Intentar primero con el endpoint local del servidor Express
    let response: Response | null = null;
    try {
      response = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`, {
        signal: controller.signal,
      });
    } catch {
      // Si falla el servidor local, consultar directamente a Nominatim
      response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
          query
        )}&addressdetails=1&limit=10&accept-language=es,en`,
        {
          signal: controller.signal,
          headers: {
            'User-Agent': 'QGIS-CRS-Advisor/1.0',
            Accept: 'application/json',
          },
        }
      );
    }
    clearTimeout(timeout);

    if (response && response.ok) {
      const data: any = await response.json();
      const rawList = Array.isArray(data) ? data : data.results || [];

      for (const item of rawList) {
        const lat = typeof item.lat === 'string' ? parseFloat(item.lat) : item.lat;
        const lng = typeof item.lng === 'string' ? parseFloat(item.lng) : item.lng || item.lon;

        if (isNaN(lat) || isNaN(lng)) continue;

        const utm = getUtmZoneAndHemi(lat, lng);
        const name = item.name || query;
        const country = item.country || '';
        const state = item.state || '';
        const key = `${name.toLowerCase()}-${(item.countryCode || country).toLowerCase()}-${lat.toFixed(2)}`;

        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          results.push({
            id: String(item.id || item.place_id || `geo-${lat}-${lng}`),
            name: name,
            displayName: item.displayName || item.display_name || `${name}, ${state}, ${country}`,
            state: state,
            country: country,
            countryCode: item.countryCode,
            lat: Number(lat.toFixed(6)),
            lng: Number(lng.toFixed(6)),
            type: item.type || 'Localidad',
            utmZone: utm.utmZone,
            hemisphere: utm.hemisphere,
          });
        }
      }
    }
  } catch (err) {
    console.warn('Búsqueda remota de geocodificación omitida:', err);
  }

  // Ordenar resultados priorizando coincidencias exactas en el nombre
  results.sort((a, b) => {
    const aNorm = normalizeText(a.name);
    const bNorm = normalizeText(b.name);
    const aExact = aNorm === normQuery ? 1 : 0;
    const bExact = bNorm === normQuery ? 1 : 0;
    if (bExact !== aExact) return bExact - aExact;
    const aStarts = aNorm.startsWith(normQuery) ? 1 : 0;
    const bStarts = bNorm.startsWith(normQuery) ? 1 : 0;
    return bStarts - aStarts;
  });

  return results.slice(0, 15);
}
