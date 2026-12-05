import './styles.css';
import { startOfYesterday, formatISO, addDays, getYear, getMonth, getDay } from 'date-fns';
import WeatherDay from './model/weather-day.js';
import Address from './model/address.js';
import { setParameter, getParameter } from './model/parameter.js';

async function weather(day, returnData = false) {
  const location = getParameter('address-in-use');
  try {
    const storedDay = await WeatherDay.retrieve(day);
    if (!storedDay || returnData) {
      const url = encodeURI(`https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline/${location}/${day}?unitGroup=metric&include=current&elements=datetime,tempmax,tempmin,precip,precipcover,humidity,windspeed,winddir,description`);
      const response = await fetch(url);
      if (!response.ok) {
        throw `Weather Visual Crossing bad request for ${day} - status: ${response.status}`;
      }
      const wData = await response.json();
      if (returnData) {
        return wData;
      } else {
        const wd = new WeatherDay(wData);
        wd.store();
      }
    }
  } catch (error) {
    console.error(error);
  }
}

async function setLocation(address) {
  setParameter('address-in-use', address);
  const isoDate = formatISO(startOfYesterday()).slice(0, 10);
  const wData = await weather(isoDate, true);
  const adr = new Address(wData);
  adr.store();
}

function populateWeatherHistory() {
  let dates = [];

  let startDay = startOfYesterday();
  let year = getYear(startDay);
  let month = getMonth(startDay);
  let day = getDay(startDay);

  while (year >= 1970) {
    let day1 = new Date(year, month, day);
    for (let i = 1; i < 16; i++) {
      dates.push(addDays(day1, -i));
    }
    year -= 1;
  }

  dates = dates.map(d => formatISO(d).slice(0, 10));

  Promise.all(dates.map(date => weather(date)))
    .then(console.log('all done'));
}

const wds = await WeatherDay.retrieveByMonthDayRange('12-29', '01-03');
console.log(wds);

