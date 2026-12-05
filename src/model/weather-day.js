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
  }

  async store() {
    const db = await WeatherDay.init();
    await db.put('weatherday', this);
  }

  static async retrieve(pk) {
    const db = await WeatherDay.init();
    const result = await db.get('weatherday', pk);
    return result;
  }

  /*   static all = [];
  
    static loadAll() {
      Collection.all = [];
      for (const item of dataIO.retrieveAll('weather-day')) {
        let props = [];
        for (const prop in item) {
          props.push(item[prop]);
        }
        new Collection(...props);
      }
    }
  
    destroy() {
      dataIO.deleteItem('weather-day', this.date);
      let i = Collection.all.indexOf(this);
      Collection.all.splice(i, 1); 
    }*/
}

export default WeatherDay;