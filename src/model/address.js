import IO from './dataIOLocal.js';

const dataIO = new IO();

class Address {
  constructor(wData) {
    this.address = wData.address; // key
    this.resolvedAddress = wData.resolvedAddress;
    this.latitude = wData.latitude;
    this.longitude = wData.longitude;
    const latRounded = String(Math.round(parseFloat(this.latitude) * 10) / 10);
    const longRounded = String(Math.round(parseFloat(this.longitude) * 10) / 10);
    this.latLongTo1DP = `lat${latRounded}_long${longRounded}`;

    Address.all.push(this);
  }

  store() {
    dataIO.storeItem('address', this.address, this);
  }

  static retrieve(address) {
    return dataIO.retrieveItem('address', address);
  }

  static all = [];

  static loadAll() {
    Address.all = [];
    for (const item of dataIO.retrieveAll('address')) {
      let props = [];
      for (const prop in item) {
        props.push(item[prop]);
      }
      new Address(...props);
    }
  }

  destroy() {
    dataIO.deleteItem('address', this.name);
    let i = Address.all.indexOf(this);
    Address.all.splice(i, 1);
  }
}

export default Address;