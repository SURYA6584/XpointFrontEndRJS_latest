import React, { useState, useEffect } from 'react';
import {
  GoogleMap,
  useLoadScript,
  Marker,
  DirectionsRenderer,
} from '@react-google-maps/api';

const libraries = ['places'];
const mapContainerStyle = {
  width: '100vw',
  height: '100vh',
};
const center = {
  lat: 37.7749,
  lng: -122.4194,
};
const options = {
  zoomControl: true,
  streetViewControl: false,
};

function Mapcheck() {
  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: "AIzaSyCn_1T2u6vzgfvEzfoNZyidFdzPjCPwhdI",
    libraries,
  });

  const [origin, setOrigin] = useState(null);
  const [destination, setDestination] = useState(null);
  const [directions, setDirections] = useState(null);

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setOrigin({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => {
          console.error('Error getting current location:', error);
        }
      );
    } else {
      console.error('Geolocation is not supported by this browser.');
    }
  }, []);

  const handleSearch = (event) => {
    const searchInput = event.target.value;
    const placesService = new window.google.maps.places.PlacesService(
      document.createElement('div')
    );

    placesService.textSearch(
      { query: searchInput },
      (results, status) => {
        if (status === window.google.maps.places.PlacesServiceStatus.OK) {
          setDestination({
            lat: results[0].geometry.location.lat(),
            lng: results[0].geometry.location.lng(),
          });
        }
      }
    );
  };

  useEffect(() => {
    if (origin && destination) {
      const directionsService = new window.google.maps.DirectionsService();

      directionsService.route(
        {
          origin: origin,
          destination: destination,
          travelMode: window.google.maps.TravelMode.DRIVING,
        },
        (result, status) => {
          if (status === window.google.maps.DirectionsStatus.OK) {
            setDirections(result);
          } else {
            console.error('Directions request failed due to ' + status);
          }
        }
      );
    }
  }, [origin, destination]);

  if (loadError) return 'Error loading maps';
  if (!isLoaded) return 'Loading Maps...';

  return (
    <div>
      <input type="text" onChange={handleSearch} placeholder="Search location" />
      <GoogleMap
        mapContainerStyle={mapContainerStyle}
        center={center} // This center is used only if geolocation fails
        zoom={10}
        options={options}
      >
        {origin && <Marker position={origin} />}
        {destination && <Marker position={destination} />}
        {directions && <DirectionsRenderer directions={directions} />}
      </GoogleMap>
    </div>
  );
}

export default Mapcheck;