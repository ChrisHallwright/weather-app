/* Use promisified indexedDB via idb for this solution
*/
import { openDB } from 'idb';

import Address from './address.js';
import { getParameter } from './parameter.js';

class WeatherDay {
  constructor(wData) {
    this.date = wData.days[0].datetime;  // key
    this.monthDay = this.date.slice(5); // index
    this.year = this.date.slice(0, 4); // index
    this.tempmax = wData.days[0].tempmax;
    this.tempmin = wData.days[0].tempmin;
    this.precip = wData.days[0].precip;
    this.precipcover = wData.days[0].precipcover;
    this.humidity = wData.days[0].humidity;
    this.windspeed = wData.days[0].windspeed;
    this.winddir = wData.days[0].winddir;
    this.description = wData.days[0].description
  }

  static async init() {
    const addressInUse = getParameter('address-in-use');
    const adr = Address.retrieve(addressInUse);
    try {
      const dbName = adr.latLongTo1DP;

      const db = await openDB(dbName, 1, {
        upgrade(db) {
          if (!db.objectStoreNames.contains('weatherday')) {
            const objectStore = db.createObjectStore('weatherday', { keyPath: 'date' });
            objectStore.createIndex('by_monthDay', 'monthDay');
            objectStore.createIndex('by_year', 'year');
          }
        }
      });
      return db;
    } catch (e) {
      return e;
    }
  }

  async store() {
    const db = await WeatherDay.init();
    await db.put('weatherday', this);
  }

  static async retrieve(pk) {
    try {
      const db = await WeatherDay.init();
      const result = await db.get('weatherday', pk);
      return result;
    } catch (e) {
      return e;
    }
  }

  static async retrieveByMonthDayRange(mdFrom, mdTo) {
    const db = await WeatherDay.init();
    try {
      let result;
      let range;
      if (mdFrom > mdTo) {
        range = IDBKeyRange.bound(mdFrom, '12-31');
        result = await db.getAllFromIndex('weatherday', 'by_monthDay', range);
        range = IDBKeyRange.bound('01-01', mdTo);
        const result2 = await db.getAllFromIndex('weatherday', 'by_monthDay', range);
        result = result.concat(result2);
      } else {
        range = IDBKeyRange.bound(mdFrom, mdTo);
        result = await db.getAllFromIndex('weatherday', 'by_monthDay', range);
      }
      return result;
    } catch (error) {
      console.error(error);
    }
  }

}

export default WeatherDay;