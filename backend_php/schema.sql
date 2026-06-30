-- Base de datos ATM Viveros

CREATE TABLE IF NOT EXISTS usuarios (
    id VARCHAR(50) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    pin VARCHAR(20) NOT NULL,
    rol VARCHAR(50),
    activo BOOLEAN DEFAULT TRUE,
    modulosAcceso VARCHAR(255),
    puedeEditar BOOLEAN DEFAULT FALSE,
    puedeEliminar BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS viveros (
    id VARCHAR(50) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    ubicacion VARCHAR(255),
    responsable VARCHAR(100),
    activo BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS mesones (
    id VARCHAR(50) PRIMARY KEY,
    idVivero VARCHAR(50),
    nombre VARCHAR(100),
    codigoUnico VARCHAR(100),
    capacidadBandejas INT,
    FOREIGN KEY (idVivero) REFERENCES viveros(id)
);

CREATE TABLE IF NOT EXISTS especies (
    id VARCHAR(50) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    sigla VARCHAR(20),
    activa BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS lotes (
    id VARCHAR(50) PRIMARY KEY,
    numeroLote VARCHAR(100),
    fechaSiembra DATE,
    idEspecie VARCHAR(50),
    ano INT,
    semana INT,
    cantidadInicial INT,
    observaciones TEXT,
    FOREIGN KEY (idEspecie) REFERENCES especies(id)
);

CREATE TABLE IF NOT EXISTS bandejas (
    id VARCHAR(50) PRIMARY KEY,
    codigoBandeja VARCHAR(100),
    idLote VARCHAR(50),
    idMeson VARCHAR(50),
    cavidades INT,
    etapa VARCHAR(50),
    plantasActuales INT,
    fechaIngreso DATE,
    FOREIGN KEY (idLote) REFERENCES lotes(id),
    FOREIGN KEY (idMeson) REFERENCES mesones(id)
);

CREATE TABLE IF NOT EXISTS movimientos (
    id VARCHAR(50) PRIMARY KEY,
    fecha DATETIME,
    idBandeja VARCHAR(50),
    desdeMeson VARCHAR(50),
    haciaMeson VARCHAR(50),
    usuario VARCHAR(100),
    FOREIGN KEY (idBandeja) REFERENCES bandejas(id)
);

CREATE TABLE IF NOT EXISTS mortalidad (
    id VARCHAR(50) PRIMARY KEY,
    fecha DATETIME,
    idBandeja VARCHAR(50),
    cantidad INT,
    tipoMuerte VARCHAR(100),
    observacion TEXT,
    FOREIGN KEY (idBandeja) REFERENCES bandejas(id)
);

CREATE TABLE IF NOT EXISTS crecimiento (
    id VARCHAR(50) PRIMARY KEY,
    fecha DATETIME,
    idBandeja VARCHAR(50),
    alturaPromedio DECIMAL(10,2),
    diametro DECIMAL(10,2),
    observacion TEXT,
    FOREIGN KEY (idBandeja) REFERENCES bandejas(id)
);

CREATE TABLE IF NOT EXISTS clima (
    id VARCHAR(50) PRIMARY KEY,
    fecha DATETIME,
    idVivero VARCHAR(50),
    tempMin DECIMAL(10,2),
    tempMax DECIMAL(10,2),
    humedad DECIMAL(10,2),
    condicion VARCHAR(100),
    riegoMinutos INT,
    estadoCortinas VARCHAR(100),
    observaciones TEXT,
    FOREIGN KEY (idVivero) REFERENCES viveros(id)
);

CREATE TABLE IF NOT EXISTS auditoria (
    id VARCHAR(50) PRIMARY KEY,
    fecha DATETIME,
    usuario VARCHAR(100),
    accion VARCHAR(100),
    modulo VARCHAR(100),
    detalle TEXT
);

-- Tablas adicionales (mencionadas en el frontend)
CREATE TABLE IF NOT EXISTS manejos (
    id VARCHAR(50) PRIMARY KEY,
    idLugar VARCHAR(50),
    tipoLugar VARCHAR(50),
    fecha DATETIME,
    tipoManejo VARCHAR(100),
    usuario VARCHAR(100),
    observaciones TEXT
);

CREATE TABLE IF NOT EXISTS mantenciones (
    id VARCHAR(50) PRIMARY KEY,
    idBandeja VARCHAR(50),
    fecha DATETIME,
    tipoMantencion VARCHAR(100),
    usuario VARCHAR(100),
    observaciones TEXT
);

CREATE TABLE IF NOT EXISTS metas (
    id VARCHAR(50) PRIMARY KEY,
    mes VARCHAR(20),
    ano VARCHAR(4),
    cantidadObjetivo INT,
    observaciones TEXT
);

CREATE TABLE IF NOT EXISTS aplicaciones (
    id VARCHAR(50) PRIMARY KEY,
    fecha DATETIME,
    idMeson VARCHAR(50),
    tipoAplicacion VARCHAR(100),
    producto VARCHAR(100),
    dosis DECIMAL(10,2),
    unidad VARCHAR(20),
    usuario VARCHAR(100),
    observaciones TEXT
);

-- Insertar usuario admin por defecto si no existe
INSERT IGNORE INTO usuarios (id, nombre, pin, rol, activo, modulosAcceso, puedeEditar, puedeEliminar) 
VALUES ('USR001', 'Administrador', '1234', 'Administrador', 1, '*', 1, 1);
