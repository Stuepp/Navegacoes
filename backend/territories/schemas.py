from typing import Any, Literal
from pydantic import BaseModel, Field, field_validator, model_validator
from common.schemas import ReferenceItem

TerritoryType = Literal["official_border", "indigenous_tribe", "decentralized_nation"]


def _validate_position(pos: Any) -> None:
    if not isinstance(pos, (list, tuple)) or len(pos) < 2:
        raise ValueError("Each GeoJSON coordinate position must be [longitude, latitude]")
    lng, lat = pos[0], pos[1]
    if not isinstance(lng, (int, float)) or isinstance(lng, bool):
        raise ValueError("Longitude must be a number")
    if not isinstance(lat, (int, float)) or isinstance(lat, bool):
        raise ValueError("Latitude must be a number")
    if not (-180 <= float(lng) <= 180):
        raise ValueError(f"Longitude {lng} out of bounds [-180, 180]")
    if not (-90 <= float(lat) <= 90):
        raise ValueError(f"Latitude {lat} out of bounds [-90, 90]")


def _validate_ring(ring: Any) -> None:
    if not isinstance(ring, list) or len(ring) < 4:
        raise ValueError("GeoJSON linear ring must have at least 4 positions")
    for pos in ring:
        _validate_position(pos)


def _validate_polygon_coords(coords: Any) -> None:
    if not isinstance(coords, list) or len(coords) == 0:
        raise ValueError("GeoJSON Polygon coordinates must be a non-empty list of rings")
    for ring in coords:
        _validate_ring(ring)


def validate_geojson_geometry(geom: dict[str, Any]) -> dict[str, Any]:
    if not isinstance(geom, dict):
        raise ValueError("geojson must be a GeoJSON Geometry object")
    geom_type = geom.get("type")
    coords = geom.get("coordinates")
    if geom_type == "Polygon":
        _validate_polygon_coords(coords)
    elif geom_type == "MultiPolygon":
        if not isinstance(coords, list) or len(coords) == 0:
            raise ValueError("GeoJSON MultiPolygon coordinates must be a non-empty list of polygons")
        for poly in coords:
            _validate_polygon_coords(poly)
    else:
        raise ValueError("geojson.type must be 'Polygon' or 'MultiPolygon'")
    return geom


class HistoricalTerritoryBase(BaseModel):
    name: str
    territory_type: TerritoryType = "official_border"
    valid_from_year: int = Field(..., ge=-4000, le=2100)
    valid_to_year: int = Field(..., ge=-4000, le=2100)
    color: str = "#d97706"
    description: str | None = None
    geojson: dict[str, Any]
    references: list[ReferenceItem] | None = None
    source_locale: str | None = "pt-BR"
    translations: dict[str, dict[str, str]] | None = None

    @field_validator("geojson")
    @classmethod
    def check_geojson(cls, value: dict[str, Any]) -> dict[str, Any]:
        return validate_geojson_geometry(value)

    @model_validator(mode="after")
    def check_year_range(self) -> "HistoricalTerritoryBase":
        if self.valid_to_year < self.valid_from_year:
            raise ValueError("valid_to_year must be greater than or equal to valid_from_year")
        return self


class HistoricalTerritoryCreate(HistoricalTerritoryBase):
    pass


class HistoricalTerritory(HistoricalTerritoryBase):
    id: int

    class Config:
        from_attributes = True
