---
title: Server-side setup
product: JDBC Connector
version: 42.7.15.1
url: https://www.enterprisedb.com/docs/jdbc_connector/latest/05a_using_advanced_queueing/serverside_setup/
lastModified: 2026-12-15T09:24:37+05:30
---

# Server-side setup

To use advanced queueing functionality on your JMS-based Java application, in EDB-PSQL or EDB-JDBC:

1. Create a user-defined message type, which can be one of the standard JMS message types. However, EDB-JDBC also supports any user-defined message types. See [Message types](https://www.enterprisedb.com/docs/jdbc_connector/latest/05a_using_advanced_queueing/message_types/) for details.
2. Create a queue table specifying the payload type. This type is typically the one created in step 1.
3. Create a queue using the queue table created in the previous step.
4. Start the queue on the database server.
5. You can use either [EDB-PSQL](#using-edb-psql) or [EDB-JDBC JMS API](#using-edb-jdbc-jms-api) in your Java application.

## Using EDB-PSQL

Invoke EDB-PSQL and connect to the EDB Postgres Advanced Server host database. Use the SPL commands in EDB-PSQL to:

- [Create a user-defined type](#create-a-user-defined-type)
- [Create the queue table](#create-a-user-defined-type)
- [Create the queue](#create-the-queue)
- [Start the queue](#start-the-queue)

### Create a user-defined type

To specify a RAW data type, create a user-defined type.

This example shows how to create a user-defined type named `mytype`:

```sql
CREATE OR REPLACE TYPE mytype AS (code INT, project TEXT, manager VARCHAR(10));
```

### Create the queue table

A queue table can hold multiple queues with the same payload type.

This example shows how to create a queue table named `MSG_QUEUE_TABLE`:

```sql
EXEC DBMS_AQADM.CREATE_QUEUE_TABLE
      (queue_table => 'MSG_QUEUE_TABLE',
       queue_payload_type => 'mytype',
       comment => 'Message queue table');
END;
```

### Create the queue

This example shows how to create a queue named `MSG_QUEUE` in the table `MSG_QUEUE_TABLE`:

```sql
EXEC DBMS_AQADM.CREATE_QUEUE 
      (queue_name => 'MSG_QUEUE', 
       queue_table => 'MSG_QUEUE_TABLE', 
       comment => 'This queue contains pending messages.');
```

### Start the queue

Once the queue is created, start the queue.

This example shows how to start a queue in the database:

```sql
EXEC DBMS_AQADM.START_QUEUE(queue_name => 'MSG_QUEUE');
commit;
```

## Using EDB-JDBC JMS API

> **Tip**
>
> The following sequence of steps is required only if you want to create message types, queue tables, and queues programmatically. If you create the message types, queue table, and queue using EDB-PSQL, then you can use the standard JMS API.

The following JMS API calls perform the same steps performed using EDB-PSQL to:

- Connect to the EDB Postgres Advanced Server database
- Create the user-defined type
- Create the queue table and queue
- Start the queue

```java
edbJmsFact = new EDBJmsConnectionFactory("localhost", 5444, "edb", "edb", "edb");

conn = (EDBJmsQueueConnection) edbJmsFact.createQueueConnection();
                        
session = (EDBJmsQueueSession) conn.createQueueSession(true, Session.CLIENT_ACKNOWLEDGE);            
            
String sql = "CREATE OR REPLACE TYPE mytype AS (code int, project TEXT);";
UDTType udtType = new UDTType(conn.getConn(), sql, "mytype");
Operation operation = new UDTTypeOperation(udtType);
operation.execute();

queueTable = session.createQueueTable(conn.getConn(), "MSG_QUEUE_TABLE", "mytype", "Message queue table");
            
Queue queue1 = new Queue(conn.getConn(), "MSG_QUEUE", "MSG_QUEUE_TABLE", "Message Queue");
operation = new QueueOperation(queue1);
operation.execute();

queue = (EDBJmsQueue) session.createQueue("MSG_QUEUE");
queue.setEdbQueueTbl(queueTable);
            
queue.start();
'''
```

> For an AI-friendly overview of our documentation, see [llms.txt](https://www.enterprisedb.com/docs/llms.txt).
