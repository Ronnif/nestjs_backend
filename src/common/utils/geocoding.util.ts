import axios from 'axios';

export async function getDistrictFromLocation(lat: number, lng: number): Promise<string | null> {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${apiKey}`;
  const response = await axios.get(url);

  const results = response.data.results;
  if (!results.length) return null;

  const districtComponent = results[0].address_components.find((comp: any) =>
    comp.types.includes('administrative_area_level_2')
  );
  return districtComponent ? districtComponent.long_name : null;
}