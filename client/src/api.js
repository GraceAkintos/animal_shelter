/*
 * Animal Shelter Website - CSC 448 Programming Assignment #2
 * Authors: Solomon Junnuri and Grace Akintoye
 * File: client/src/api.js
 * One shared connection to the Express API. Every page imports this.
 */
import axios from 'axios';


const api = axios.create({
  baseURL: '/api',
  withCredentials: true, // send the login cookie with every request
});

// Turns a failed request into a message to show the user.
// Our server always replies { error: "..." }; if the server is down, there's no reply at all.
export function getErrorMessage(error) {
  return error.response?.data?.error || 'Could not reach the server. Please try again.';
}

export default api;