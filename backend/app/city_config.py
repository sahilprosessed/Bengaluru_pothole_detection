"""Bangalore city configuration — coordinates, bounds, and seed data."""

CITY_NAME = "Bangalore"
CITY_STATE = "Karnataka"
MUNICIPALITY = "BBMP"

DEFAULT_LAT = 12.9716
DEFAULT_LNG = 77.5946
MAP_ZOOM = 12

# Rough bounding box for coordinate validation
BOUNDS = {
    "min_lat": 12.734,
    "max_lat": 13.139,
    "min_lng": 77.379,
    "max_lng": 77.844,
}

BANGALORE_WARDS = [
    {"name": "Indiranagar", "ward_number": 1, "area_sq_km": 4.2, "population": 95000, "latitude": 12.9784, "longitude": 77.6408},
    {"name": "Koramangala", "ward_number": 2, "area_sq_km": 3.8, "population": 88000, "latitude": 12.9279, "longitude": 77.6271},
    {"name": "Jayanagar", "ward_number": 3, "area_sq_km": 3.5, "population": 82000, "latitude": 12.9308, "longitude": 77.5838},
    {"name": "Malleshwaram", "ward_number": 4, "area_sq_km": 3.1, "population": 76000, "latitude": 13.0035, "longitude": 77.5640},
    {"name": "Whitefield", "ward_number": 5, "area_sq_km": 5.6, "population": 110000, "latitude": 12.9698, "longitude": 77.7500},
    {"name": "Electronic City", "ward_number": 6, "area_sq_km": 4.9, "population": 98000, "latitude": 12.8456, "longitude": 77.6603},
    {"name": "Hebbal", "ward_number": 7, "area_sq_km": 4.4, "population": 87000, "latitude": 13.0358, "longitude": 77.5970},
    {"name": "BTM Layout", "ward_number": 8, "area_sq_km": 3.3, "population": 79000, "latitude": 12.9166, "longitude": 77.6101},
    {"name": "Yelahanka", "ward_number": 9, "area_sq_km": 5.1, "population": 92000, "latitude": 13.1007, "longitude": 77.5963},
    {"name": "MG Road", "ward_number": 10, "area_sq_km": 2.8, "population": 68000, "latitude": 12.9750, "longitude": 77.6063},
]

BANGALORE_ROADS = [
    {"name": "Outer Ring Road", "ward_id": 5, "length_km": 12.5, "traffic_level": 9, "latitude": 12.9698, "longitude": 77.7500},
    {"name": "MG Road", "ward_id": 10, "length_km": 3.2, "traffic_level": 9, "latitude": 12.9750, "longitude": 77.6063},
    {"name": "Indiranagar 100ft Road", "ward_id": 1, "length_km": 2.8, "traffic_level": 8, "latitude": 12.9784, "longitude": 77.6408},
    {"name": "Koramangala 80ft Road", "ward_id": 2, "length_km": 3.5, "traffic_level": 8, "latitude": 12.9279, "longitude": 77.6271},
    {"name": "Jayanagar 4th Block", "ward_id": 3, "length_km": 2.1, "traffic_level": 7, "latitude": 12.9308, "longitude": 77.5838},
    {"name": "Sampige Road", "ward_id": 4, "length_km": 1.9, "traffic_level": 7, "latitude": 13.0035, "longitude": 77.5640},
    {"name": "Hosur Road", "ward_id": 6, "length_km": 8.4, "traffic_level": 9, "latitude": 12.8456, "longitude": 77.6603},
    {"name": "Bellary Road", "ward_id": 7, "length_km": 6.2, "traffic_level": 8, "latitude": 13.0358, "longitude": 77.5970},
    {"name": "Bannerghatta Road", "ward_id": 8, "length_km": 5.5, "traffic_level": 8, "latitude": 12.9166, "longitude": 77.6101},
    {"name": "Doddaballapur Road", "ward_id": 9, "length_km": 7.1, "traffic_level": 7, "latitude": 13.1007, "longitude": 77.5963},
]


def is_within_bounds(lat: float, lng: float) -> bool:
    return (
        BOUNDS["min_lat"] <= lat <= BOUNDS["max_lat"]
        and BOUNDS["min_lng"] <= lng <= BOUNDS["max_lng"]
    )


def nearest_ward_id(lat: float, lng: float) -> int:
    """Return ward id nearest to the given coordinates."""
    best_id = 1
    best_dist = float("inf")
    for ward in BANGALORE_WARDS:
        dlat = lat - ward["latitude"]
        dlng = lng - ward["longitude"]
        dist = dlat * dlat + dlng * dlng
        if dist < best_dist:
            best_dist = dist
            best_id = ward["ward_number"]
    return best_id
