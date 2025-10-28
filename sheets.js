import axios from "axios";
import Papa from "papaparse";

// Add your public CSV link from .env
const SHEET_URL = process.env.SHEET_URL;

export async function getSheetData(tabName) {
  try {
    // Google Sheets CSV URL format: ?gid=TAB_ID&output=csv
    const url = `${SHEET_URL}&sheet=${tabName}`;
    const response = await axios.get(url);
    const data = Papa.parse(response.data, { header: true }).data;
    return data;
  } catch (err) {
    console.error("Error fetching sheet:", err);
    return [];
  }
}
