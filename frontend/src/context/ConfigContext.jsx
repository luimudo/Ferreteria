import React, { createContext, useContext, useEffect, useState } from 'react';
import axios from 'axios';

const DEFAULT_CONFIG = { nombre_empresa: 'Ferreteria PRO', logo_url: null };
const ConfigContext = createContext(DEFAULT_CONFIG);

export const ConfigProvider = ({ children }) => {
    const [config, setConfig] = useState(DEFAULT_CONFIG);

    useEffect(() => {
        axios
            .get('/api/configuracion')
            .then((res) => {
                if (res.data) {
                    setConfig(res.data);
                }
            })
            .catch(() => {});
    }, []);

    useEffect(() => {
        if (config.nombre_empresa) {
            document.title = config.nombre_empresa;
        }
    }, [config.nombre_empresa]);

    return <ConfigContext.Provider value={config}>{children}</ConfigContext.Provider>;
};

export const useConfig = () => useContext(ConfigContext);
