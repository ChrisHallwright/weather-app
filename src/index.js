import './styles.css';
import { startOfYesterday, formatISO } from 'date-fns';

import IO from './dataIOLocal.js';
const dataIO = new IO();

async function weather(location, day) {
  try {
    const response = await fetch(`https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline/${location}/${day}?unitGroup=metric&include=current&elements=datetime,tempmax,tempmin,precip,precipcover,humidity,windspeed,winddir,description`);
    if (!response.ok) {
      throw 'Weather Visual Crossing bad request';
    }
    const wData = await response.json();
    await getData(wData);
  } catch (error) {
    console.error(error);
  }
}

async function getData(wData) {
  const adr = new Address(wData);
  const wd = new WeatherDay(wData);
//  console.log(adr);
//  console.log(wd);
//  dataIO.storeItem('address', 'FitzNth', adr);
//  dataIO.storeItem('weatherday', '2026-11-28', wd);
}

class Address {
  constructor(wData) {
    this.address = wData.address; // key
    this.resolvedAddress = wData.resolvedAddress;
    this.latitude = wData.latitude;
    this.longitude = wData.longitude;
  }
}

class WeatherDay {
  constructor(wData) {
    this.address = wData.address;  // key
    this.date = wData.days[0].datetime;  // key
    this.tempmax = wData.days[0].tempmax;
    this.tempmin = wData.days[0].tempmin;
    this.precip = wData.days[0].precip;
    this.precipcover = wData.days[0].precipcover;
    this.humidity = wData.days[0].humidity;
    this.windspeed = wData.days[0].windspeed;
    this.winddir = wData.days[0].winddir;
    this.description = wData.days[0].description
  }
}

let db;
const request = window.indexedDB.open('WeatherDB', 3);
request.onerror = (event) => {
  console.error("You didn't allow the weather trends app to use IndexedDB!");
};
request.onupgradeneeded = (event) => {
  db = event.target.result;
};
request.onsuccess = (event) => {

  db = event.target.result;

};

function setLocation(address) {
 // const isoDate = formatISO(startOfYesterday()).slice(0, 10);
 // weather(address, isoDate);
  const adr = dataIO.retrieveItem('address', 'FitzNth');
  const wd = dataIO.retrieveItem('weatherday', '2026-11-28');
  console.log(adr);
  console.log(wd);
  const latRounded = String(Math.round(parseFloat(adr.latitude) * 10) / 10);
  const longRounded = String(Math.round(parseFloat(adr.longitude) * 10) / 10);
  const dbName = `lat${latRounded}_long${longRounded}`;
  console.log(dbName);
}
setLocation('Fitzroy North,Australia');
