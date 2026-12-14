import './styles.css';
import { startOfYesterday, formatISO, addDays, getYear, getMonth, getDate } from 'date-fns';
import WeatherDay from './model/weather-day.js';
import Address from './model/address.js';
import { setParameter, getParameter } from './model/parameter.js';
import Chart from 'chart.js/auto';

Address.loadAll();
const sel = document.querySelector('#location');

function refreshChart() {
  const oldChart = Chart.getChart('weatherdays');
  if (oldChart) {
    const chartType = document.querySelector('#chart-type');
    chartType.dispatchEvent(new Event('change'));
  }
}

// Select address to display
let opt;
for (let adr of Address.all) {
  opt = document.createElement('option');
  opt.textContent = adr.address;

  if (adr.address === getParameter('address-in-use')) {
    opt.selected = true;
  }

  sel.appendChild(opt);
}
sel.addEventListener('change', (e) => {
  setParameter('address-in-use', e.target.value);
  refreshChart();
});

const dt = document.querySelector('#date-to');
dt.value = formatISO(startOfYesterday()).slice(0, 10);
dt.addEventListener('change', (e) => {
  if (e.target.value > formatISO(startOfYesterday()).slice(0, 10)) {
    alert('Please choose a date before today to ensure we only load historical data.');
    dt.value = formatISO(startOfYesterday()).slice(0, 10);
  }
  refreshChart();
});

async function weather(day, returnData = false) {
  const location = getParameter('address-in-use');
  try {
    const storedDay = await WeatherDay.retrieve(day);
    if (storedDay && !returnData) {
      return 0;
    }
    if (!storedDay || returnData) {
      const url = encodeURI(`https://weather.visualcrossing.com/VisualCrossingWebServices/rest/services/timeline/${location}/${day}?unitGroup=metric&include=current&elements=datetime,tempmax,tempmin,precip,precipcover,humidity,windspeed,winddir,description`);
      const response = await fetch(url);
      if (!response.ok) {
        if (response.status === 429) {
          const limitReason = await response.text();
          return limitReason;
        } else if (response.status === 400) {
          throw `Invalid location '${location}'`;
        } else {
          throw `Weather Visual Crossing bad request for ${day} - status: ${response.status}`;
        }
      }
      const wData = await response.json();
      if (returnData) {
        return wData;
      } else {
        const wd = new WeatherDay(wData);
        wd.store();
        return 1;
      }
    }
  } catch (error) {
    alert(error);
  }
}

const locNew = document.querySelector('#new-location');
locNew.addEventListener('change', async (e) => {
  const newAdr = e.target.value.trim();
  if (newAdr) {
    const priorAddress = getParameter('address-in-use');
    try {
      if (Address.all.find(adr => adr.address == newAdr)) {
        throw `We already know '${newAdr}' as a location.`;
      } else {
        setParameter('address-in-use', e.target.value);
        const isoDate = formatISO(startOfYesterday()).slice(0, 10);
        const wData = await weather(isoDate, true);
        if (!!wData && wData.resolvedAddress) {
          if (window.confirm(
            `The new location '${newAdr}' resolves to the following full address:
            ${wData.resolvedAddress}
            
Please confirm if you want to start a new series of Weather Visual Crossing requests for this address.
Note there is a risk of exceeding your query quota if you have a free account!`)) {
            const adr = new Address(wData);
            adr.store();
            window.location.reload();
          } else {
            setParameter('address-in-use', priorAddress);
            e.target.value = '';
          }
        } else {
          setParameter('address-in-use', priorAddress);
          if (wData) {
            throw `Error checking address validity (using Weather Visual Crossing):\n${wData}`;
          }
        }
      }
    } catch (error) {
      e.target.value = '';
      setParameter('address-in-use', priorAddress);
      alert(error);
    }
  }
});

function fifteenDays(endYear) {
  let result = [];
  const dt = document.querySelector('#date-to');

  let startDay = dt.value;
  let month = getMonth(startDay);
  let day = getDate(startDay);
  let day1 = new Date(endYear, month, day);
  let iso;
  for (let i = 0; i < 15; i++) {
    iso = formatISO(addDays(day1, -i)).slice(0, 10);
    if (iso > '1970-01-01') {
      result.push(iso);
    }
  }

  // Ensure only full fifteen days are returned - i.e. none at start of 1970
  if (result.length < 15) {
    result = [];
  }

  return result;
}

async function populateWeatherHistory() {
  let dates = [];

  const dt = document.querySelector('#date-to');
  let year = getYear(dt.value);

  while (year >= 1970) {
    dates = dates.concat(fifteenDays(year))
    year -= 1;
  }

  Promise.all(dates.map(date => weather(date)))
    .then((values) => {
      // Filter any undefined results from thrown errors
      let validValues = values.filter((item) => item !== undefined);

      // Extract any 'too many request' errors from the Weather Visual Crossing API
      let tmrErrArray = Array.from(new Set(validValues));
      tmrErrArray = tmrErrArray.filter((item) => item !== 0 && item !== 1);
      let errString = ''
      if (tmrErrArray.length) {
        for (let err of tmrErrArray) {
          errString += '; ' + err;
          validValues = validValues.filter((item) => item !== err);
        }
      }

      const added = validValues.reduce((t, i) => t + i, 0);
      return `${added} weather day records added${errString}`;
    })
    .then(result => {
      const stats = document.querySelector('#update-stats');
      stats.textContent = result;
    })
    .then(setTimeout(() => {
      const stats = document.querySelector('#update-stats');
      stats.textContent = '';
    }, 8000));
}

async function getAverages() {
  const dayRange = fifteenDays(2020).sort();
  const mdFrom = dayRange[0].slice(5)
  const mdTo = dayRange.at(-1).slice(5)
  const wds = await WeatherDay.retrieveByMonthDayRange(mdFrom, mdTo);
  wds.sort((wd1, wd2) => {
    return wd1.date > wd2.date ? 0 : -1
  });

  let yearAverages = [];

  let year, tots, avg;
  let i = 0;
  while (i < wds.length) {
    year = wds[i].year;
    tots = {
      'tempmax': 0,
      'tempmin': 0,
      'precip': 0,
      'precipcover': 0,
      'humidity': 0,
      'windspeed': 0
    };
    let j = 0;
    while (j < 15 && i < wds.length) {
      tots.tempmax += wds[i].tempmax;
      tots.tempmin += wds[i].tempmin;
      tots.precip += wds[i].precip;
      tots.precipcover += wds[i].precipcover;
      tots.humidity += wds[i].humidity;
      tots.windspeed += wds[i].windspeed;
      i++;
      j++;
    }
    avg = {
      'year': year,
      'tempmax': Math.round(tots.tempmax / 1.5) / 10,
      'tempmin': Math.round(tots.tempmin / 1.5) / 10,
      'precip': Math.round(tots.precip / 1.5) / 10,
      'precipcover': Math.round(tots.precipcover / 1.5) / 10,
      'humidity': Math.round(tots.humidity / 1.5) / 10,
      'windspeed': Math.round(tots.windspeed / 1.5) / 10
    };
    yearAverages.push(avg);
  }

  return yearAverages;
}

const loadBtn = document.querySelector('button#load');
loadBtn.addEventListener('click', (e) => {
  populateWeatherHistory();
  refreshChart();
});

// Chart!
const chartType = document.querySelector('#chart-type');
chartType.addEventListener('change', chartAverages);

async function chartAverages(e) {
  const yearAverages = await getAverages();
  const oldChart = Chart.getChart('weatherdays');
  if (oldChart) {
    oldChart.destroy();
  }
  let currentChart = new Chart(
    document.getElementById('weatherdays'),
    {
      type: 'bar',
      data: {
        labels: yearAverages.map(row => row.year),
        datasets: [
          {
            label: `Avge of last 15 days ${e.target.selectedOptions[0].textContent} by year`,
            data: yearAverages.map(row => row[e.target.value])
          }
        ]
      }
    }
  );
};




