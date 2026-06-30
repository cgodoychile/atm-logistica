<?php
// backend_php/api.php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, GET, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

require_once 'config.php';

try {
    $input = file_get_contents('php://input');
    $request = json_decode($input, true);

    if (!$request) {
        if ($_SERVER['REQUEST_METHOD'] === 'GET') {
            echo json_encode(["status" => "success", "message" => "API Vivero ATM PHP online."]);
            exit;
        }
        throw new Exception("Petición no válida");
    }

    $action = $request['action'] ?? '';
    $payload = $request['payload'] ?? [];
    
    $responseData = null;
    $db = getDB();

    switch ($action) {
        case "GET_ALL_DATA":
            $responseData = getAllData($db);
            break;
        case "LOGIN":
            $responseData = handleLogin($db, $payload);
            break;
        // CREATE
        case "CREATE_USUARIO": $responseData = createRecord($db, "usuarios", $payload); break;
        case "CREATE_VIVERO": $responseData = createRecord($db, "viveros", $payload); break;
        case "CREATE_MESON": $responseData = createRecord($db, "mesones", $payload); break;
        case "CREATE_ESPECIE": $responseData = createRecord($db, "especies", $payload); break;
        case "CREATE_LOTE": $responseData = createRecord($db, "lotes", $payload); break;
        case "CREATE_BANDEJA": $responseData = createRecord($db, "bandejas", $payload); break;
        case "CREATE_CLIMA": $responseData = createRecord($db, "clima", $payload); break;
        // REGISTROS Y OTROS
        case "CREATE_MOVIMIENTO": $responseData = registrarMovimiento($db, $payload); break;
        case "CREATE_MORTALIDAD": $responseData = createRecord($db, "mortalidad", $payload); break;
        case "CREATE_CRECIMIENTO": $responseData = createRecord($db, "crecimiento", $payload); break;
        case "CREATE_MANEJO": $responseData = createRecord($db, "manejos", $payload); break;
        case "CREATE_MANTENCION": $responseData = createRecord($db, "mantenciones", $payload); break;
        case "CREATE_META": $responseData = createRecord($db, "metas", $payload); break;
        case "CREATE_APLICACION": $responseData = createRecord($db, "aplicaciones", $payload); break;

        // UPDATE
        case "UPDATE_USUARIO": $responseData = updateRecord($db, "usuarios", $payload['id'] ?? '', $payload); break;
        case "UPDATE_VIVERO": $responseData = updateRecord($db, "viveros", $payload['id'] ?? '', $payload); break;
        case "UPDATE_MESON": $responseData = updateRecord($db, "mesones", $payload['id'] ?? '', $payload); break;
        case "UPDATE_ESPECIE": $responseData = updateRecord($db, "especies", $payload['id'] ?? '', $payload); break;
        case "UPDATE_LOTE": $responseData = updateRecord($db, "lotes", $payload['id'] ?? '', $payload); break;
        case "UPDATE_BANDEJA": $responseData = updateRecord($db, "bandejas", $payload['id'] ?? '', $payload); break;
        case "UPDATE_CLIMA": $responseData = updateRecord($db, "clima", $payload['id'] ?? '', $payload); break;

        // DELETE
        case "DELETE_USUARIO": $responseData = deleteRecord($db, "usuarios", $payload['id'] ?? '', $payload); break;
        case "DELETE_VIVERO": $responseData = deleteRecord($db, "viveros", $payload['id'] ?? '', $payload); break;
        case "DELETE_MESON": $responseData = deleteRecord($db, "mesones", $payload['id'] ?? '', $payload); break;
        case "DELETE_ESPECIE": $responseData = deleteRecord($db, "especies", $payload['id'] ?? '', $payload); break;
        case "DELETE_LOTE": $responseData = deleteRecord($db, "lotes", $payload['id'] ?? '', $payload); break;
        case "DELETE_BANDEJA": $responseData = deleteRecord($db, "bandejas", $payload['id'] ?? '', $payload); break;
        case "DELETE_CLIMA": $responseData = deleteRecord($db, "clima", $payload['id'] ?? '', $payload); break;

        default:
            throw new Exception("Acción no reconocida: " . $action);
    }

    echo json_encode(["success" => true, "data" => $responseData]);

} catch (Exception $e) {
    echo json_encode(["success" => false, "error" => $e->getMessage()]);
}

// -------------------------------------------------------------
// FUNCIONES
// -------------------------------------------------------------

function getAllData($db) {
    $tables = [
        'usuarios' => 'usuarios',
        'viveros' => 'viveros',
        'mesones' => 'mesones',
        'especies' => 'especies',
        'lotes' => 'lotes',
        'bandejas' => 'bandejas',
        'movimientos' => 'movimientos',
        'mortalidad' => 'mortalidad',
        'crecimientos' => 'crecimiento',
        'manejos' => 'manejos',
        'mantenciones' => 'mantenciones',
        'metas' => 'metas',
        'clima' => 'clima',
        'aplicaciones' => 'aplicaciones',
        'auditoria' => 'auditoria'
    ];
    $data = [];
    foreach ($tables as $key => $table) {
        $stmt = $db->query("SELECT * FROM $table");
        $rows = $stmt->fetchAll();
        // Convertir booleanos o ints si es necesario
        foreach($rows as &$row) {
            if(isset($row['activo'])) $row['activo'] = (bool)$row['activo'];
            if(isset($row['activa'])) $row['activa'] = (bool)$row['activa'];
            if(isset($row['puedeEditar'])) $row['puedeEditar'] = (bool)$row['puedeEditar'];
            if(isset($row['puedeEliminar'])) $row['puedeEliminar'] = (bool)$row['puedeEliminar'];
        }
        $data[$key] = $rows;
    }
    return $data;
}

function handleLogin($db, $payload) {
    $pin = $payload['pin'] ?? '';
    $stmt = $db->prepare("SELECT * FROM usuarios WHERE pin = ? AND activo = 1");
    $stmt->execute([$pin]);
    $user = $stmt->fetch();
    if ($user) {
        return [
            'id' => $user['id'],
            'nombre' => $user['nombre'],
            'rol' => $user['rol'],
            'modulosAcceso' => $user['modulosAcceso'],
            'puedeEditar' => (bool)$user['puedeEditar'],
            'puedeEliminar' => (bool)$user['puedeEliminar']
        ];
    }
    throw new Exception("PIN incorrecto o usuario inactivo.");
}

function generateId($db, $table, $prefix) {
    $stmt = $db->query("SELECT id FROM $table WHERE id LIKE '$prefix%' ORDER BY LENGTH(id) DESC, id DESC LIMIT 1");
    $lastId = $stmt->fetchColumn();
    if ($lastId) {
        $num = (int)substr($lastId, strlen($prefix));
        return $prefix . str_pad($num + 1, 3, '0', STR_PAD_LEFT);
    }
    return $prefix . '001';
}

function logAction($db, $usuario, $accion, $modulo, $detalle) {
    $stmt = $db->prepare("INSERT INTO auditoria (id, fecha, usuario, accion, modulo, detalle) VALUES (?, ?, ?, ?, ?, ?)");
    $id = 'LOG' . time() . rand(100,999);
    $stmt->execute([$id, date('Y-m-d H:i:s'), $usuario, $accion, $modulo, $detalle]);
}

function createRecord($db, $table, $payload) {
    $usuario = $payload['__usuario__'] ?? 'Desconocido';
    unset($payload['__usuario__']);
    
    if (empty($payload['id'])) {
        $prefix = strtoupper(substr($table, 0, 3));
        $payload['id'] = generateId($db, $table, $prefix);
    }
    
    // Convert boolean values to 1/0
    foreach($payload as $key => $val) {
        if(is_bool($val)) {
            $payload[$key] = $val ? 1 : 0;
        }
    }

    $keys = array_keys($payload);
    $fields = implode(', ', $keys);
    $placeholders = implode(', ', array_fill(0, count($keys), '?'));
    $values = array_values($payload);

    $stmt = $db->prepare("INSERT INTO $table ($fields) VALUES ($placeholders)");
    $stmt->execute($values);

    logAction($db, $usuario, "CREAR", strtoupper($table), "ID: " . $payload['id']);
    
    return $payload;
}

function updateRecord($db, $table, $id, $payload) {
    if (!$id) throw new Exception("ID es requerido para actualizar");
    $usuario = $payload['__usuario__'] ?? 'Desconocido';
    unset($payload['__usuario__']);
    unset($payload['id']);
    
    $setParts = [];
    $values = [];
    foreach ($payload as $key => $val) {
        $setParts[] = "$key = ?";
        if(is_bool($val)) {
            $val = $val ? 1 : 0;
        }
        $values[] = $val;
    }
    $values[] = $id;
    
    if (!empty($setParts)) {
        $setStr = implode(', ', $setParts);
        $stmt = $db->prepare("UPDATE $table SET $setStr WHERE id = ?");
        $stmt->execute($values);
    }

    logAction($db, $usuario, "EDITAR", strtoupper($table), "ID: $id");
    
    $payload['id'] = $id;
    return $payload;
}

function deleteRecord($db, $table, $id, $payload) {
    if (!$id) throw new Exception("ID es requerido para eliminar");
    $usuario = $payload['__usuario__'] ?? 'Desconocido';
    
    $stmt = $db->prepare("DELETE FROM $table WHERE id = ?");
    $stmt->execute([$id]);

    logAction($db, $usuario, "ELIMINAR", strtoupper($table), "ID: $id");
    
    return ["success" => true, "deletedId" => $id];
}

function registrarMovimiento($db, $payload) {
    $db->beginTransaction();
    try {
        $movimiento = createRecord($db, "movimientos", $payload);
        
        $stmt = $db->prepare("UPDATE bandejas SET idMeson = ? WHERE id = ?");
        $stmt->execute([$payload['haciaMeson'], $payload['idBandeja']]);
        
        $db->commit();
        return $movimiento;
    } catch (Exception $e) {
        $db->rollBack();
        throw $e;
    }
}
