var Service, Characteristic;

module.exports = function(homebridge){
  Service = homebridge.hap.Service;
  Characteristic = homebridge.hap.Characteristic;
  homebridge.registerAccessory("homebridge-rootedtoon", "RootedToon", RootedToon);
};

class RootedToon{
	constructor(log,config){
	this.log = log;
	this.name = config.name;
        this.apiroute = config.apiroute || "localhost";
	this.maxTemp = config.maxTemp || 26;
	this.minTemp = config.minTemp || 10;
	this.manufacturer = config.manufacturer || "Eneco";
	this.model = config.model || "RootedToon";
	this.serial_number = config.serial_number || "XXX.XXX.XXX.XXX";

	this.log(this.name, this.apiroute);

	this.temperatureDisplayUnits = Characteristic.TemperatureDisplayUnits.CELSIUS;
	this.currentTemperature = 19;
	this.currentRelativeHumidity = 0;
	this.heatingCoolingState = Characteristic.CurrentHeatingCoolingState.OFF;
	this.targetTemperature = 21;
	this.targetRelativeHumidity = 0;
	this.heatingThresholdTemperature = 22;
	this.coolingThresholdTemperature = 16;
	this.targetHeatingCoolingState = Characteristic.TargetHeatingCoolingState.AUTO;
	this.service = new Service.Thermostat(this.name);
	}

	getServices() {

            const informationService = new Service.AccessoryInformation()
                .setCharacteristic(Characteristic.Manufacturer, this.manufacturer)
                .setCharacteristic(Characteristic.Model, this.model)
                .setCharacteristic(Characteristic.SerialNumber, this.serial_number)

	    this.service
		.getCharacteristic(Characteristic.CurrentHeatingCoolingState)
		.onGet(this.getCurrentHeatingCoolingState.bind(this));

	   this.service
		.getCharacteristic(Characteristic.TargetHeatingCoolingState)
		.onGet(this.getTargetHeatingCoolingState.bind(this))
		.onSet(this.setTargetHeatingCoolingState.bind(this));

	    this.service
                .getCharacteristic(Characteristic.CurrentTemperature)
		.setProps({
			minValue: 0,
			maxValue: 50,
			minStep: 0.5
		})
		.onGet(this.getCurrentTemperature.bind(this));

	    this.service
		.getCharacteristic(Characteristic.TargetTemperature)
		.setProps({
                        minValue: this.minTemp,
                        maxValue: this.maxTemp,
                        minStep: 0.5
                })
		.onGet(this.getTargetTemperature.bind(this))
		.onSet(this.setTargetTemperature.bind(this));

	    this.service
		.getCharacteristic(Characteristic.TemperatureDisplayUnits)
		.onGet(this.getTemperatureDisplayUnits.bind(this))
		.onSet(this.setTemperatureDisplayUnits.bind(this));

             return [informationService, this.service];
        }

	async getCurrentHeatingCoolingState() {
		this.log("getCurrentHeatingCoolingState from:", this.apiroute+"/happ_thermstat?action=getThermostatInfo");
		const response = await fetch(this.apiroute+"/happ_thermstat?action=getThermostatInfo");
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		const json = await response.json();
		this.log("currentHeatingCoolingState is %s", json.burnerInfo);
		this.currentHeatingCoolingState = json.burnerInfo;
		this.service.setCharacteristic(Characteristic.CurrentHeatingCoolingState, this.currentHeatingCoolingState);
		return this.currentHeatingCoolingState;
	}

	async getTargetHeatingCoolingState() {
            return Characteristic.TargetHeatingCoolingState.AUTO;
        }

	async setTargetHeatingCoolingState(value) {
            // Mode is always AUTO; ignore external set attempts
        }

	async getCurrentTemperature() {
      	    this.log("getCurrentTemperature from:", this.apiroute+"/happ_thermstat?action=getThermostatInfo");
		const response = await fetch(this.apiroute+"/happ_thermstat?action=getThermostatInfo");
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		const json = await response.json();
		this.currentTemperature = parseFloat((parseFloat(json.currentTemp) / 100).toFixed(1));
		this.log("Current temperature is %s", this.currentTemperature);
		return this.currentTemperature;
	}

	async getTargetTemperature() {
		this.log("getTargetTemperature from:", this.apiroute+"/happ_thermstat?action=getThermostatInfo");
		const response = await fetch(this.apiroute+"/happ_thermstat?action=getThermostatInfo");
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		const json = await response.json();
		this.targetTemperature = parseFloat((parseFloat(json.currentSetpoint) / 100).toFixed(1));
		this.log("Target temperature is %s", this.targetTemperature);
		return this.targetTemperature;
	}

	async setTargetTemperature(value) {
		const inputValue = value * 100;
		this.log("setTargetTemperature:", this.apiroute+"/happ_thermstat?action=setSetpoint&Setpoint="+inputValue);
		const response = await fetch(this.apiroute+"/happ_thermstat?action=setSetpoint&Setpoint="+inputValue);
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
	}

	async getTemperatureDisplayUnits() {
		this.log("getTemperatureDisplayUnits:", this.temperatureDisplayUnits);
		return this.temperatureDisplayUnits;
	}

	async setTemperatureDisplayUnits(value) {
		this.log("setTemperatureDisplayUnits from %s to %s", this.temperatureDisplayUnits, value);
		this.temperatureDisplayUnits = Characteristic.TemperatureDisplayUnits.CELSIUS;
	}
}
