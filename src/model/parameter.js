import IO from './dataIOLocal.js';

const dataIO = new IO();

const setParameter = function (parameterName, parameterValue) {
  dataIO.storeItem('parameter', parameterName, parameterValue);
};

const getParameter = function (parameterName) {
  return dataIO.retrieveItem('parameter', parameterName);
};

export { setParameter, getParameter };