#!/usr/bin/env python3
"""
CPU Load Test Script
Generates 70% CPU load on the current machine
"""
import multiprocessing
import time
import sys

def cpu_intensive_task(target_load=0.7, duration=300):
    """
    Generate CPU load by keeping CPU busy for target_load percentage of time
    
    Args:
        target_load: Target CPU utilization (0.0 to 1.0)
        duration: Total duration in seconds
    """
    interval = 0.1  # Check every 100ms
    busy_time = interval * target_load
    idle_time = interval * (1 - target_load)
    
    end_time = time.time() + duration
    
    while time.time() < end_time:
        # Busy period - do CPU intensive work
        start = time.time()
        while (time.time() - start) < busy_time:
            # CPU intensive calculation
            _ = sum(i * i for i in range(1000))
        
        # Idle period - sleep
        time.sleep(idle_time)


def generate_load(num_cores=None, target_load=0.7, duration=300):
    """
    Generate CPU load across multiple cores
    
    Args:
        num_cores: Number of CPU cores to use (None = all cores)
        target_load: Target CPU utilization per core (0.0 to 1.0)
        duration: Duration in seconds
    """
    if num_cores is None:
        num_cores = multiprocessing.cpu_count()
    
    print(f"🔥 Starting CPU load test:")
    print(f"   Target Load: {target_load * 100}%")
    print(f"   CPU Cores: {num_cores}")
    print(f"   Duration: {duration} seconds")
    print(f"   Press Ctrl+C to stop early\n")
    
    # Create worker processes
    processes = []
    for i in range(num_cores):
        p = multiprocessing.Process(
            target=cpu_intensive_task,
            args=(target_load, duration)
        )
        p.start()
        processes.append(p)
        print(f"✓ Started worker {i+1}/{num_cores}")
    
    try:
        # Monitor progress
        start_time = time.time()
        while any(p.is_alive() for p in processes):
            elapsed = int(time.time() - start_time)
            remaining = duration - elapsed
            if remaining > 0:
                print(f"\r⏱️  Running... {elapsed}s elapsed, {remaining}s remaining", end='', flush=True)
            time.sleep(1)
        
        print(f"\n\n✅ CPU load test completed after {duration} seconds")
        
    except KeyboardInterrupt:
        print(f"\n\n⚠️  Stopping CPU load test...")
        for p in processes:
            p.terminate()
            p.join()
        print("✅ All workers stopped")


if __name__ == "__main__":
    import argparse
    
    parser = argparse.ArgumentParser(description='Generate CPU load for testing')
    parser.add_argument(
        '--load',
        type=float,
        default=0.7,
        help='Target CPU load (0.0 to 1.0), default: 0.7 (70%%)'
    )
    parser.add_argument(
        '--cores',
        type=int,
        default=None,
        help='Number of CPU cores to use (default: all cores)'
    )
    parser.add_argument(
        '--duration',
        type=int,
        default=300,
        help='Duration in seconds (default: 300 = 5 minutes)'
    )
    
    args = parser.parse_args()
    
    # Validate input
    if not 0.0 <= args.load <= 1.0:
        print("❌ Error: Load must be between 0.0 and 1.0")
        sys.exit(1)
    
    if args.cores is not None and args.cores < 1:
        print("❌ Error: Cores must be at least 1")
        sys.exit(1)
    
    try:
        generate_load(
            num_cores=args.cores,
            target_load=args.load,
            duration=args.duration
        )
    except Exception as e:
        print(f"\n❌ Error: {e}")
        sys.exit(1)
