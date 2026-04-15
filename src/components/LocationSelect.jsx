import React, { useEffect, useMemo, useState } from 'react';
import {
  getLocationStates,
  getLocationDistricts,
  getLocationSubdistricts,
  getLocationPlaces
} from '../services/api';
import { useLang } from '../context/LanguageContext';

const EMPTY_LIST = [];

const emptyValue = {
  state: '',
  stateCode: '',
  district: '',
  districtCode: '',
  taluka: '',
  talukaCode: '',
  village: '',
  villageCode: '',
  placeType: ''
};

const normalize = (value) => ({ ...emptyValue, ...(value || {}) });

const getOptionValue = (option) => `${option.type || 'item'}:${option.code}`;

const findByValue = (options, value) => {
  if (!value) return null;
  return options.find((option) => getOptionValue(option) === value) || null;
};

const FieldState = ({ loading, error, empty, onRetry, t }) => {
  if (loading) return <p className="location-select-hint">{t('common.loading')}</p>;
  if (error) {
    return (
      <div className="location-select-error">
        <span>{error}</span>
        <button type="button" onClick={onRetry}>{t('common.retry')}</button>
      </div>
    );
  }
  if (empty) return <p className="location-select-hint">{t('common.noOptions')}</p>;
  return null;
};

const LocationSelect = ({ variant = 'buy', value, onChange }) => {
  const { t } = useLang();
  const cls = variant === 'sell' ? 'sell' : 'buy';
  const selected = normalize(value);

  const [states, setStates] = useState(EMPTY_LIST);
  const [districts, setDistricts] = useState(EMPTY_LIST);
  const [talukas, setTalukas] = useState(EMPTY_LIST);
  const [places, setPlaces] = useState(EMPTY_LIST);
  const [placeSearch, setPlaceSearch] = useState('');
  const [loading, setLoading] = useState({
    states: true,
    districts: false,
    talukas: false,
    places: false
  });
  const [errors, setErrors] = useState({});
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let alive = true;
    setLoading((prev) => ({ ...prev, states: true }));
    setErrors((prev) => ({ ...prev, states: '' }));
    getLocationStates()
      .then((data) => {
        if (!alive) return;
        setStates(data);
      })
      .catch((error) => {
        if (!alive) return;
        setStates(EMPTY_LIST);
        setErrors((prev) => ({ ...prev, states: error.message }));
      })
      .finally(() => {
        if (alive) setLoading((prev) => ({ ...prev, states: false }));
      });
    return () => { alive = false; };
  }, [reloadKey]);

  useEffect(() => {
    if (!selected.stateCode) {
      setDistricts(EMPTY_LIST);
      return;
    }

    let alive = true;
    setLoading((prev) => ({ ...prev, districts: true }));
    setErrors((prev) => ({ ...prev, districts: '' }));
    getLocationDistricts(selected.stateCode)
      .then((data) => {
        if (!alive) return;
        setDistricts(data);
      })
      .catch((error) => {
        if (!alive) return;
        setDistricts(EMPTY_LIST);
        setErrors((prev) => ({ ...prev, districts: error.message }));
      })
      .finally(() => {
        if (alive) setLoading((prev) => ({ ...prev, districts: false }));
      });
    return () => { alive = false; };
  }, [selected.stateCode, reloadKey]);

  useEffect(() => {
    if (!selected.districtCode) {
      setTalukas(EMPTY_LIST);
      return;
    }

    let alive = true;
    setLoading((prev) => ({ ...prev, talukas: true }));
    setErrors((prev) => ({ ...prev, talukas: '' }));
    getLocationSubdistricts(selected.districtCode)
      .then((data) => {
        if (!alive) return;
        setTalukas(data);
      })
      .catch((error) => {
        if (!alive) return;
        setTalukas(EMPTY_LIST);
        setErrors((prev) => ({ ...prev, talukas: error.message }));
      })
      .finally(() => {
        if (alive) setLoading((prev) => ({ ...prev, talukas: false }));
      });
    return () => { alive = false; };
  }, [selected.districtCode, reloadKey]);

  useEffect(() => {
    if (!selected.talukaCode) {
      setPlaces(EMPTY_LIST);
      return;
    }

    let alive = true;
    setLoading((prev) => ({ ...prev, places: true }));
    setErrors((prev) => ({ ...prev, places: '' }));
    getLocationPlaces(selected.talukaCode, selected.districtCode)
      .then((data) => {
        if (!alive) return;
        setPlaces(data);
      })
      .catch((error) => {
        if (!alive) return;
        setPlaces(EMPTY_LIST);
        setErrors((prev) => ({ ...prev, places: error.message }));
      })
      .finally(() => {
        if (alive) setLoading((prev) => ({ ...prev, places: false }));
      });
    return () => { alive = false; };
  }, [selected.talukaCode, selected.districtCode, reloadKey]);

  const setState = (rawValue) => {
    const option = findByValue(states, rawValue);
    onChange({
      ...emptyValue,
      state: option?.name || '',
      stateCode: option?.code || ''
    });
  };

  const setDistrict = (rawValue) => {
    const option = findByValue(districts, rawValue);
    onChange({
      ...selected,
      district: option?.name || '',
      districtCode: option?.code || '',
      taluka: '',
      talukaCode: '',
      village: '',
      villageCode: '',
      placeType: ''
    });
  };

  const setTaluka = (rawValue) => {
    const option = findByValue(talukas, rawValue);
    onChange({
      ...selected,
      taluka: option?.name || '',
      talukaCode: option?.code || '',
      village: '',
      villageCode: '',
      placeType: ''
    });
    setPlaceSearch('');
  };

  const setPlace = (rawValue) => {
    const option = findByValue(places, rawValue);
    onChange({
      ...selected,
      village: option?.name || '',
      villageCode: option?.code || '',
      placeType: option?.type || ''
    });
    if (option) setPlaceSearch('');
  };

  const filteredPlaces = useMemo(() => {
    const term = placeSearch.trim().toLowerCase();
    if (!term) return places;
    return places.filter((place) => place.name.toLowerCase().includes(term));
  }, [places, placeSearch]);

  const retry = () => setReloadKey((key) => key + 1);

  const stateValue = selected.stateCode ? `state:${selected.stateCode}` : '';
  const districtValue = selected.districtCode ? `district:${selected.districtCode}` : '';
  const talukaValue = selected.talukaCode ? `subdistrict:${selected.talukaCode}` : '';
  const placeValue = selected.villageCode ? `${selected.placeType || 'village'}:${selected.villageCode}` : '';

  return (
    <>
      <div>
        <label className={`${cls}-field-label`}>{t('sell.state')}*</label>
        <select
          className={`${cls}-select`}
          value={stateValue}
          disabled={loading.states}
          onChange={(e) => setState(e.target.value)}
        >
          <option value="">{t('common.selectState')}</option>
          {states.map((state) => (
            <option key={getOptionValue(state)} value={getOptionValue(state)}>{state.name}</option>
          ))}
        </select>
        <FieldState
          loading={loading.states}
          error={errors.states}
          empty={!loading.states && !errors.states && states.length === 0}
          onRetry={retry}
          t={t}
        />
      </div>

      <div>
        <label className={`${cls}-field-label`}>{t('sell.district')}*</label>
        <select
          className={`${cls}-select`}
          value={districtValue}
          disabled={!selected.stateCode || loading.districts}
          onChange={(e) => setDistrict(e.target.value)}
        >
          <option value="">{t('common.selectDistrict')}</option>
          {districts.map((district) => (
            <option key={getOptionValue(district)} value={getOptionValue(district)}>{district.name}</option>
          ))}
        </select>
        <FieldState
          loading={loading.districts}
          error={errors.districts}
          empty={!!selected.stateCode && !loading.districts && !errors.districts && districts.length === 0}
          onRetry={retry}
          t={t}
        />
      </div>

      <div>
        <label className={`${cls}-field-label`}>{t('sell.taluka')}*</label>
        <select
          className={`${cls}-select`}
          value={talukaValue}
          disabled={!selected.districtCode || loading.talukas}
          onChange={(e) => setTaluka(e.target.value)}
        >
          <option value="">{t('common.selectTaluka')}</option>
          {talukas.map((taluka) => (
            <option key={getOptionValue(taluka)} value={getOptionValue(taluka)}>{taluka.name}</option>
          ))}
        </select>
        <FieldState
          loading={loading.talukas}
          error={errors.talukas}
          empty={!!selected.districtCode && !loading.talukas && !errors.talukas && talukas.length === 0}
          onRetry={retry}
          t={t}
        />
      </div>

      <div>
        <label className={`${cls}-field-label`}>{t('sell.village')}*</label>
        <input
          className={`${cls}-input location-search-input`}
          type="search"
          value={placeSearch}
          disabled={!selected.talukaCode || loading.places}
          placeholder={t('common.searchLocation')}
          onChange={(e) => setPlaceSearch(e.target.value)}
        />
        <select
          className={`${cls}-select location-place-select`}
          value={placeValue}
          disabled={!selected.talukaCode || loading.places}
          onChange={(e) => setPlace(e.target.value)}
        >
          <option value="">{t('common.selectVillage')}</option>
          {filteredPlaces.map((place) => (
            <option key={getOptionValue(place)} value={getOptionValue(place)}>
              {place.name}{place.type === 'urban_local_body' ? ` (${t('common.cityTown')})` : ''}
            </option>
          ))}
        </select>
        <FieldState
          loading={loading.places}
          error={errors.places}
          empty={!!selected.talukaCode && !loading.places && !errors.places && places.length === 0}
          onRetry={retry}
          t={t}
        />
      </div>
    </>
  );
};

export default LocationSelect;

