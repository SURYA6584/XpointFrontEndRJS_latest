import React, { useState, useEffect, useContext, useRef } from "react";
import {
  GoogleMap,
  Marker,
  useLoadScript,
  DirectionsRenderer,
} from "@react-google-maps/api";
import { ShopContext } from "./shopContextApi";
import { BASE_URL } from "../../IPConfig";

const MapApp = ({handleRouteSortedShops}) => {
  const { isLoaded } = useLoadScript({
    googleMapsApiKey: "AIzaSyBrWQM67zDw-8DfNXg35dtnqh0oMSJAXZU", // Replace with your Google Maps API key
    libraries: ["places"],
  });

  const { shops, loading } = useContext(ShopContext);

  const [userLocation, setUserLocation] = useState(null); // User's current location
  const [selectedShop, setSelectedShop] = useState(null); // Selected shop
  const [directions, setDirections] = useState(null); // Directions result
  const [distance, setDistance] = useState(""); // Distance to the shop
  const [duration, setDuration] = useState(""); // Duration to the shop
  const [searchedAddress, setsearchedAddress] = useState(null); // Duration to the shop
  const [nearestShops, setNearestShops] = useState([]); // Top 5 nearest shops
  const [isShopVisible, setIsShopVisible] = useState(true);


  const autocompleteRef = useRef(null); // Ref for autocomplete input field

  const shopIcon = {
    url: "https://img.icons8.com/color/48/000000/shop.png", // Shop icon
    scaledSize: { width: 40, height: 40 },
  };

  const handleClose = () => {
    setIsShopVisible(false);
  };

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
          setUserLocation(location);

          if (!loading && shops.length > 0) {
            const directionsService =
              new window.google.maps.DirectionsService();

            // Map through shops and calculate distance and duration dynamically
            const shopPromises = shops.map((shop, index) => {
              return new Promise((resolve, reject) => {
                directionsService.route(
                  {
                    origin: location,
                    destination: {
                      lat: parseFloat(shop.latitude),
                      lng: parseFloat(shop.longitude),
                    },
                    travelMode: window.google.maps.TravelMode.DRIVING, // Or use DRIVING, BICYCLING, etc.
                  },
                  (result, status) => {
                    if (status === window.google.maps.DirectionsStatus.OK) {
                      const route = result.routes[0].legs[0];
                      resolve({
                        shop: shop,
                        distance: route.distance.text,
                        duration: route.duration.text,
                      });
                    } else {
                      reject(
                        `Directions request failed for shop ${shop.id} due to ${status}`
                      );
                    }
                  }
                );
              });
            });

            // After all distances and durations are calculated, update state
            Promise.all(shopPromises)
              .then((shopDistances) => {
                // Sort the shops based on the distance
                const sortedShops = shopDistances
                  .sort(
                    (a, b) => parseFloat(a.distance) - parseFloat(b.distance)
                  )
                  .slice(0, 5);

                setNearestShops(sortedShops);
                handleRouteSortedShops(sortedShops)
              })
              .catch((error) => {
                console.error("Error in Directions API:", error);
              });
          }
        },
        (error) => {
          console.error("Error getting current location:", error);
        }
      );
    } else {
      console.error("Geolocation is not supported by this browser.");
    }
  }, [loading, shops ]);

  console.log("top 5 shop", nearestShops);

  useEffect(() => {
    if (isLoaded && autocompleteRef.current) {
      const autocomplete = new window.google.maps.places.Autocomplete(
        autocompleteRef.current
      );

      autocomplete.addListener("place_changed", () => {
        const place = autocomplete.getPlace();
        if (place.geometry && place.geometry.location) {
          setsearchedAddress({
            lat: place.geometry.location.lat(),
            lng: place.geometry.location.lng(),
          });
        } else {
          console.error("Place geometry not found.");
        }
      });
    }
  }, [isLoaded]);

  useEffect(() => {
    if (selectedShop) {
      handleShopClick(selectedShop);
    }
  }, [isLoaded, selectedShop,]); // Depend on travelModeState

  // Function to handle shop click and directions calculation
  const handleShopClick = (shop) => {
    setSelectedShop(shop);
    setIsShopVisible(true);
    if (userLocation && shop) {
      const directionsService = new window.google.maps.DirectionsService();

      directionsService.route(
        {
          origin: userLocation,
          destination: {
            lat: parseFloat(shop.latitude),
            lng: parseFloat(shop.longitude),
          },
          travelMode:  window.google.maps.TravelMode.DRIVING, // Directly use travelModeState here
        },
        (result, status) => {
          if (status === window.google.maps.DirectionsStatus.OK) {
            setDirections(result);

            // Extract distance and duration
            const route = result.routes[0].legs[0];
            setDistance(route.distance.text);
            setDuration(route.duration.text);
          } else {
            console.error("Directions request failed due to " + status);
          }
        }
      );
    }
  };

  return isLoaded ? (
    <div className="p-4 bg-gray-100 rounded-lg">
      <div className="mb-4">
        <input
          ref={autocompleteRef}
          type="text"
          className="w-[600px] p-2 border border-gray-300 rounded-md shadow-sm focus:ring focus:ring-blue-300"
          placeholder="Enter your address"
        />
      </div>

      <div className="h-[500px] rounded-lg overflow-hidden shadow-lg">
        <GoogleMap
          zoom={14}
          center={userLocation || { lat: 12.971598, lng: 77.594566 }}
          mapContainerStyle={{ width: "100%", height: "100%" }}
        >
          {/* User's Current Location Marker */}
          {userLocation && (
            <Marker
              position={userLocation}
              icon={{
                url: "https://img.icons8.com/fluency/48/000000/user-location.png",
                scaledSize: { width: 30, height: 30 },
              }}
              title="You are here"
            />
          )}

          {searchedAddress && <Marker position={searchedAddress} />}

          {/* Shop Markers */}
          {shops.map((shop, index) => (
            <Marker
              key={index}
              position={{
                lat: parseFloat(shop.latitude),
                lng: parseFloat(shop.longitude),
              }}
              icon={shopIcon}
              title={shop.shopName}
              onClick={() => handleShopClick(shop)} // Set selected shop on click
            />
          ))}

          {/* Directions Renderer */}
          {directions && <DirectionsRenderer directions={directions} />}
        </GoogleMap>
      </div>

      {/* Distance and Duration */}
      {isShopVisible && selectedShop && (
        <div className="absolute bottom-[10px]  bg-white p-4 rounded-lg shadow-md">
         
          <div className="flex item-row">
            <div>
              <button
                onClick={handleClose}
                className="absolute  right-2  bottom-[180px] text-[40px] text-gray-400 hover:text-gray-600"
                aria-label="Close"
              >
                &times;
              </button>
              <h3 className="text-lg font-semibold text-gray-700">
                Shop Details
              </h3>
              {selectedShop.profile_pic && (
                <img
                  src={`${BASE_URL}/${selectedShop.profile_pic}`}
                  alt={`${selectedShop.shopName} Logo`}
                  className="w-16 h-16 rounded-full mt-2"
                />
              )}
              <p className="text-gray-600">
                <strong>Shop Name:</strong> {selectedShop.shopName}
              </p>
              <p className="text-gray-600">
                <strong>Owner Name:</strong> {selectedShop.ownerName}
              </p>
              <p className="text-gray-600">
                <strong>Contact Info:</strong> {selectedShop.contactInfo}
              </p>
              <p className="text-gray-600">
                <strong>Location:</strong> {selectedShop.location}
              </p>
            </div>

            {/* Route Details */}
            <div>
              <h3 className="text-lg font-semibold text-gray-700 mt-4">
                Route Details
              </h3>
              <p className="text-gray-600">
                <strong>Destination:</strong> {selectedShop.shopName}
              </p>
              <p className="text-gray-600">
                <strong>Distance:</strong> {distance}
              </p>
              <p className="text-gray-600">
                <strong>Duration:</strong> {duration}
              </p>
            </div>
          </div>
        </div>
      )}
    </div> //e
  ) : (
    <div className="text-center text-gray-500">Loading...</div>
  );
};

export default MapApp;
