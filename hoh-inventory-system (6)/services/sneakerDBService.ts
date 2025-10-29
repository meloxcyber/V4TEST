import { SneakerSearchResult } from '../types';

const API_KEY = '5bab139a02mshea7568b3682363cp19b4f8jsn341f77ec6350';
const API_HOST = 'sneaker-database-stockx.p.rapidapi.com';
const API_URL = `https://sneaker-database-stockx.p.rapidapi.com/getproducts`;

export async function searchSneakers(query: string): Promise<SneakerSearchResult[]> {
  const urlWithParams = new URL(API_URL);
  urlWithParams.searchParams.append('keywords', query);
  urlWithParams.searchParams.append('limit', '20');

  const options = {
    method: 'GET',
    headers: {
      'X-RapidAPI-Key': API_KEY,
      'X-RapidAPI-Host': API_HOST,
    },
  };

  try {
    const response = await fetch(urlWithParams.toString(), options);
    if (!response.ok) {
      try {
        const errorData = await response.json();
        throw new Error(errorData.message || `API Error: ${response.statusText}`);
      } catch (e) {
         throw new Error(`API Error: ${response.statusText}`);
      }
    }
    const data = await response.json();
    return data as SneakerSearchResult[];
  } catch (error) {
    console.error("SneakerDB API Fetch Error:", error);
    if (error instanceof Error) {
        throw new Error(`Failed to fetch sneaker data. ${error.message}`);
    }
    throw new Error('An unknown error occurred while fetching sneaker data.');
  }
}
