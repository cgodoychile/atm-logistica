<?php
// backend_php/config.php

// Configuración de la zona horaria (Chile)
date_default_timezone_set('America/Santiago');

// Configuración de la base de datos
define('DB_HOST', 'localhost');
define('DB_NAME', 'atm_viveros');
define('DB_USER', 'root');
define('DB_PASS', '');

function getDB() {
    static $db = null;
    if ($db === null) {
        try {
            $dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4";
            $options = [
                PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES   => false,
            ];
            $db = new PDO($dsn, DB_USER, DB_PASS, $options);
            
            // Forzar la zona horaria en MySQL a GMT-4 (Chile)
            $db->exec("SET time_zone = '-04:00';");
            
        } catch (\PDOException $e) {
            throw new \PDOException($e->getMessage(), (int)$e->getCode());
        }
    }
    return $db;
}
