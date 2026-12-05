import './styles.css';
import { startOfYesterday, formatISO } from 'date-fns';
import WeatherDay from './model/weather-day.js';
import Address from './model/address.js';
import { setParameter, getParameter } from './model/parameter.js';

async function weather(day) {
  const location = getParameter('address-in-use');
  try {
    const storedDay = await WeatherDay.retrieve(day);
    console.log(storedDay);
    if (!storedDay) {
      const url = encodeURI(`https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline/${location}/${day}?unitGroup=metric&include=current&elements=datetime,tempmax,tempmin,precip,precipcover,humidity,windspeed,winddir,description`);
      const response = await fetch(url);
      if (!response.ok) {
        throw 'Weather Visual Crossing bad request - status: ' + response.status;
      }
      const wData = await response.json();
      const wd = new WeatherDay(wData);
      wd.store();
      return wData;
    }
  } catch (error) {
    console.error(error);
  }
}

async function setLocation(address) {
  setParameter('address-in-use', address);
  const isoDate = formatISO(startOfYesterday()).slice(0, 10);
  const wData = await weather(isoDate);
  const adr = new Address(wData);
  adr.store();
}


