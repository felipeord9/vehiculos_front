import axios from 'axios'
import { config } from "../config";
const url = `${config.apiUrl2}/om`;

const findOrdenes = async () => {
  const token = JSON.parse(localStorage.getItem("token"))
  const { data } = await axios.get(url, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  })
  return data
}

const findOrdenesPendientes = async () => {
  const token = JSON.parse(localStorage.getItem("token"))
  const { data } = await axios.get(`${url}/pendientes`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  })
  return data
}

const findOrdenesJuanPablo = async () => {
  const token = JSON.parse(localStorage.getItem("token"))
  const { data } = await axios.get(`${url}/consulta/juan/pablo`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  })
  return data
}
const findOrdenesJuanPabloPend = async () => {
  const token = JSON.parse(localStorage.getItem("token"))
  const { data } = await axios.get(`${url}/consulta/juan/pablo/pendientes`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  })
  return data
}


const findOneOrden = async (id) => {
  const token = JSON.parse(localStorage.getItem("token"))
  const { data } = await axios.get(`${url}/${id}`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  })
  return data
}

const findOrdenesByAgency = async (co) => {
  const token = JSON.parse(localStorage.getItem("token"))
  const { data } = await axios.get(`${url}/co/${co}`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  })
  return data
}
const findOrdenesByAgencyPend = async (co) => {
  const token = JSON.parse(localStorage.getItem("token"))
  const { data } = await axios.get(`${url}/co/pendientes/${co}`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  })
  return data
}

const findOrdenesByUser = async (username) => {
  const token = JSON.parse(localStorage.getItem("token"))
  const { data } = await axios.get(`${url}/user/${username}`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  })
  return data
}

const createOrden = (body) => {
  const token = JSON.parse(localStorage.getItem("token"))
  return fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    },
    body: JSON.stringify(body),
  })
    .then((res) => res.json())
    .then((res) => res);
};

const updateOrden = async (id, body) => {
  const token = JSON.parse(localStorage.getItem("token"))
  const { data } = await axios.patch(`${url}/${id}`, body, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  })
  return data
}

const deleteOrden= async (id) => {
  const token = JSON.parse(localStorage.getItem("token"))
  const { data } = await axios.delete(`${url}/id/${id}`, {
    headers: {
      Authorization: `Bearer ${token}`
    }
  })
  return data
};

export { 
  findOrdenes,
  findOrdenesPendientes,
  findOrdenesJuanPablo,
  findOrdenesJuanPabloPend,
  findOneOrden,
  findOrdenesByAgency,
  findOrdenesByAgencyPend,
  findOrdenesByUser,
  createOrden,
  updateOrden,
  deleteOrden 
};