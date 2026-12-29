import { API_URL } from "@env";
import { URLSearchParams } from "react-native-url-polyfill";

import { FETCH_HEADERS } from "@/constants";
import {
  allDataSourcesSchema,
  createDeviceSchema,
  propertiesSchema,
  deviceReadSchema,
  deviceTypeSchema,
  FetchMeasurementsOptions,
  measurementsSchema,
} from "@/types/api";
import { handleRequestErrors } from "@/utils/handleRequestErrors";

export async function fetchDeviceType(deviceName: string) {
  const response = await fetch(`${API_URL}/device_type/${deviceName}`, {
    ...(await FETCH_HEADERS()),
  });

  const data = await handleRequestErrors(response);
  const jsonData = await data.json();
  return deviceTypeSchema.parse(jsonData);
}

export async function fetchDeviceMeasurements(deviceName: string, fetchOptions: FetchMeasurementsOptions) {
  const args: [string, string][] = Object.entries(fetchOptions)
    .filter(([, value]) => !!value)
    .map(([key, value]) => [key, String(value)]);

  const params = new URLSearchParams(args);
  const url = `${API_URL}/device/${deviceName}/measurements?${params.toString()}`;

  const response = await fetch(url, {
    ...(await FETCH_HEADERS()),
  });

  const data = await handleRequestErrors(response);
  const jsonData = await data.json();
  return measurementsSchema.parse(jsonData);
}

export async function fetchDeviceProperties(deviceName: string) {
  const response = await fetch(`${API_URL}/device/${deviceName}/properties`, {
    ...(await FETCH_HEADERS()),
  });

  const data = await handleRequestErrors(response);
  const jsonData = await data.json();
  return propertiesSchema.parse(jsonData);
}

export async function activateDevice({ name, activationSecret }: { name: string; activationSecret: string }) {
  const response = await fetch(`${API_URL}/device`, {
    ...(await FETCH_HEADERS()),
    method: "POST",
    body: JSON.stringify({
      name,
      activation_secret: activationSecret,
    }),
  });

  const data = await handleRequestErrors(response);
  const jsonData = await data.json();

  return createDeviceSchema.parse(jsonData);
}

export async function fetchDevice(deviceName: string) {
  const response = await fetch(`${API_URL}/device/${deviceName}`, {
    ...(await FETCH_HEADERS()),
  });

  const data = await handleRequestErrors(response);
  const jsonData = await data.json();
  return deviceReadSchema.parse(jsonData);
}

/**
 * The devices of the account. A failed request THROWS (no network, server down, 5xx): an empty list would count as
 * a successful answer, replace the last known devices on screen and in the saved cache, and show every data source
 * as not connected (16-12-2026, during a server reboot). Only `null` (no devices) is an empty list.
 */
export async function fetchDevices() {
  const response = await fetch(`${API_URL}/device/all`, {
    ...(await FETCH_HEADERS()),
  });
  const data = await handleRequestErrors(response);
  const jsonData = await data.json();

  if (jsonData === null) return [];
  if (!Array.isArray(jsonData)) {
    throw new Error("Invalid data format received from server for devices");
  }

  const parsedDevices = [];
  for (const deviceData of jsonData) {
    try {
      const { device_type } = deviceData;
      if (device_type && device_type.name) {
        // Add a type property based on device_type.name
        deviceData.type = device_type.name;
      }
      const parsedDevice = allDataSourcesSchema.parse(deviceData);
      parsedDevices.push(parsedDevice);
    } catch (error) {
      console.error("Error parsing device data:", error);
    }
  }

  return parsedDevices;
}

/** Store in which room a device is (lib/rooms). */
export async function setDeviceRoom({ name, room }: { name: string; room: string }) {
  const response = await fetch(`${API_URL}/device/${name}/room`, {
    ...(await FETCH_HEADERS()),
    method: "PUT",
    body: JSON.stringify({ room }),
  });
  await handleRequestErrors(response);
}

/** Store what the participant calls a device; "" for no own name. */
export async function setDeviceOwnName({ name, ownName }: { name: string; ownName: string }) {
  const response = await fetch(`${API_URL}/device/${name}/own_name`, {
    ...(await FETCH_HEADERS()),
    method: "PUT",
    body: JSON.stringify({ own_name: ownName }),
  });
  await handleRequestErrors(response);
}
