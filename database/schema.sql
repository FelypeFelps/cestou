CREATE DATABASE IF NOT EXISTS cestou_p2
    CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci;

USE cestou_p2;

CREATE TABLE IF NOT EXISTS contas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tipo ENUM('pessoa', 'loja') NOT NULL,
    nome VARCHAR(120) NOT NULL,
    email VARCHAR(254) NOT NULL,
    senha_hash VARCHAR(255) NOT NULL,
    loja_nome VARCHAR(150),
    loja_logo VARCHAR(2048),
    loja_bairro VARCHAR(100),
    loja_endereco VARCHAR(200),
    loja_whatsapp VARCHAR(13),
    UNIQUE KEY contas_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE IF NOT EXISTS produtos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(150) NOT NULL,
    marca VARCHAR(100) NOT NULL,
    embalagem VARCHAR(50) NOT NULL
) ENGINE=InnoDB;

-- O mesmo script atualiza instalações anteriores sem reatribuir os produtos cadastrados.
SET @sql_produtos_lojas = (
    SELECT IF(COUNT(*) = 0,
        'ALTER TABLE produtos
            ADD COLUMN loja_id INT,
            ADD COLUMN preco DECIMAL(10, 2),
            ADD COLUMN descricao VARCHAR(255),
            ADD CONSTRAINT produtos_contas_fk FOREIGN KEY (loja_id) REFERENCES contas(id)',
        'SELECT 1'
    )
    FROM information_schema.COLUMNS
    WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'produtos' AND COLUMN_NAME = 'loja_id'
);
PREPARE atualizar_produtos FROM @sql_produtos_lojas;
EXECUTE atualizar_produtos;
DEALLOCATE PREPARE atualizar_produtos;
